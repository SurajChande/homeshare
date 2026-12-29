-- Live checks for 00006 and 00007. Creates throwaway users, then deletes them.
-- Does not read or change existing HomeShare rows.

DO $$
DECLARE
  listing_owner_id uuid := gen_random_uuid();
  renter_id uuid := gen_random_uuid();
  outsider_id uuid := gen_random_uuid();
  society_a uuid;
  society_b uuid;
  listing_id uuid;
  booking_id uuid;
  complaint_id uuid;
  seen int;
  failed text;
BEGIN
  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) VALUES
    ('00000000-0000-0000-0000-000000000000', listing_owner_id, 'authenticated', 'authenticated',
     'phase2-owner-' || listing_owner_id || '@example.test', crypt('phase2-test-pass', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}', '{"display_name":"Phase2 Owner"}', now(), now(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', renter_id, 'authenticated', 'authenticated',
     'phase2-renter-' || renter_id || '@example.test', crypt('phase2-test-pass', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}', '{"display_name":"Phase2 Renter"}', now(), now(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', outsider_id, 'authenticated', 'authenticated',
     'phase2-outsider-' || outsider_id || '@example.test', crypt('phase2-test-pass', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}', '{"display_name":"Phase2 Outsider"}', now(), now(), '', '', '', '');

  INSERT INTO societies (name, city) VALUES ('Phase2 Society A', 'Pune') RETURNING id INTO society_a;
  INSERT INTO societies (name, city) VALUES ('Phase2 Society B', 'Pune') RETURNING id INTO society_b;

  INSERT INTO memberships (society_id, user_id, flat, role, status) VALUES
    (society_a, listing_owner_id, 'A-101', 'resident', 'verified'),
    (society_b, outsider_id, 'B-202', 'resident', 'verified');

  INSERT INTO listings (
    owner_id, title, description, category, daily_price_cents, deposit_cents, city, is_active
  ) VALUES (
    listing_owner_id, 'Phase2 drill', 'test listing', 'tools', 1000, 200, 'Pune', true
  ) RETURNING id INTO listing_id;

  -- User cannot make themselves admin
  PERFORM set_config('request.jwt.claim.sub', renter_id::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', renter_id, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  BEGIN
    UPDATE profiles SET is_admin = true WHERE id = renter_id;
    RESET ROLE;
    RAISE EXCEPTION 'self-admin update was allowed';
  EXCEPTION
    WHEN insufficient_privilege THEN
      RESET ROLE;
    WHEN OTHERS THEN
      RESET ROLE;
      IF SQLERRM = 'self-admin update was allowed' THEN
        RAISE;
      END IF;
      IF SQLERRM NOT LIKE '%Only an admin can change admin access%' AND SQLERRM NOT LIKE '%row-level security%' THEN
        RAISE EXCEPTION 'unexpected self-admin error: %', SQLERRM;
      END IF;
  END;

  SELECT count(*) INTO seen FROM profiles WHERE id = renter_id AND is_admin;
  IF seen <> 0 THEN
    RAISE EXCEPTION 'renter became admin';
  END IF;

  -- Booking insert ignores a forged price and paid status
  PERFORM set_config('request.jwt.claim.sub', renter_id::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', renter_id, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  INSERT INTO bookings (listing_id, renter_id, owner_id, start_date, end_date, status, total_cents)
  VALUES (listing_id, renter_id, renter_id, '2026-03-01', '2026-03-02', 'paid', 1)
  RETURNING id INTO booking_id;
  RESET ROLE;

  IF (SELECT total_cents FROM bookings WHERE id = booking_id) <> 2200 THEN
    RAISE EXCEPTION 'booking price was not recalculated by the server';
  END IF;
  IF (SELECT status FROM bookings WHERE id = booking_id) <> 'pending' THEN
    RAISE EXCEPTION 'booking status was not forced to pending';
  END IF;
  IF (SELECT b.owner_id FROM bookings b WHERE b.id = booking_id) <> listing_owner_id THEN
    RAISE EXCEPTION 'booking owner was not taken from the listing';
  END IF;

  -- User cannot change price or mark paid
  PERFORM set_config('request.jwt.claim.sub', renter_id::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', renter_id, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  BEGIN
    UPDATE bookings SET total_cents = 1 WHERE id = booking_id;
    RESET ROLE;
    RAISE EXCEPTION 'price change was allowed';
  EXCEPTION
    WHEN OTHERS THEN
      RESET ROLE;
      IF SQLERRM = 'price change was allowed' THEN RAISE; END IF;
      IF SQLERRM NOT LIKE '%Booking details cannot be changed%' THEN
        RAISE EXCEPTION 'unexpected price-change error: %', SQLERRM;
      END IF;
  END;

  PERFORM set_config('request.jwt.claim.sub', renter_id::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', renter_id, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  BEGIN
    UPDATE bookings SET status = 'paid' WHERE id = booking_id;
    RESET ROLE;
    RAISE EXCEPTION 'paid status change was allowed';
  EXCEPTION
    WHEN OTHERS THEN
      RESET ROLE;
      IF SQLERRM = 'paid status change was allowed' THEN RAISE; END IF;
      IF SQLERRM NOT LIKE '%Status change%' THEN
        RAISE EXCEPTION 'unexpected paid-status error: %', SQLERRM;
      END IF;
  END;

  -- Owner can still approve, then the payment functions can record the intent and paid status
  PERFORM set_config('request.jwt.claim.sub', listing_owner_id::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', listing_owner_id, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  UPDATE bookings SET status = 'approved' WHERE id = booking_id;
  RESET ROLE;
  IF (SELECT status FROM bookings WHERE id = booking_id) <> 'approved' THEN
    RAISE EXCEPTION 'owner could not approve the booking';
  END IF;

  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.jwt.claim.role', '', true);
  PERFORM set_config('request.jwt.claims', '', true);
  IF auth.uid() IS NOT NULL THEN
    RAISE EXCEPTION 'trusted payment path still had a user id';
  END IF;
  UPDATE bookings SET stripe_payment_intent_id = 'pi_test_phase2' WHERE id = booking_id;
  UPDATE bookings SET status = 'paid' WHERE id = booking_id;
  IF (SELECT stripe_payment_intent_id FROM bookings WHERE id = booking_id) <> 'pi_test_phase2' THEN
    RAISE EXCEPTION 'trusted payment intent update did not stick';
  END IF;
  IF (SELECT status FROM bookings WHERE id = booking_id) <> 'paid' THEN
    RAISE EXCEPTION 'trusted payment update did not stick';
  END IF;

  -- Complaint in society A is hidden from a verified member of society B
  INSERT INTO complaints (society_id, reporter_id, title, description, category)
  VALUES (society_a, listing_owner_id, 'Leaking tap', 'Kitchen tap drips', 'plumbing')
  RETURNING id INTO complaint_id;

  INSERT INTO storage.objects (bucket_id, name, owner, metadata)
  VALUES (
    'complaint-images',
    society_a::text || '/' || listing_owner_id::text || '/tap.jpg',
    listing_owner_id,
    '{"mimetype":"image/jpeg"}'
  );

  PERFORM set_config('request.jwt.claim.sub', outsider_id::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', outsider_id, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO seen FROM complaints WHERE id = complaint_id;
  IF seen <> 0 THEN
    RESET ROLE;
    RAISE EXCEPTION 'outsider could read another society complaint';
  END IF;
  SELECT count(*) INTO seen FROM storage.objects
   WHERE bucket_id = 'complaint-images'
     AND name = society_a::text || '/' || listing_owner_id::text || '/tap.jpg';
  RESET ROLE;
  IF seen <> 0 THEN
    RAISE EXCEPTION 'outsider could read another society photo';
  END IF;

  -- Same-society member can read the complaint
  PERFORM set_config('request.jwt.claim.sub', listing_owner_id::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', listing_owner_id, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO seen FROM complaints WHERE id = complaint_id;
  RESET ROLE;
  IF seen <> 1 THEN
    RAISE EXCEPTION 'society member could not read their complaint';
  END IF;

  -- Cleanup throwaway rows only. Storage rows are removed with the Storage API.
  DELETE FROM complaints WHERE id = complaint_id;
  DELETE FROM bookings WHERE id = booking_id;
  DELETE FROM listings WHERE id = listing_id;
  DELETE FROM memberships WHERE society_id IN (society_a, society_b);
  DELETE FROM societies WHERE id IN (society_a, society_b);
  DELETE FROM auth.users WHERE id IN (listing_owner_id, renter_id, outsider_id);
END $$;
