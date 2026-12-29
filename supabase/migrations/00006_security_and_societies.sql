-- 00006: close admin/booking holes, fix phone signup, add societies and memberships.
-- Requests with no auth.uid() (SQL editor, service role, signup trigger) are trusted.
-- RLS still blocks anonymous clients.
BEGIN;

-- Phone signups have no email, so the old fallback produced NULL and broke signup.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name',
                           split_part(NEW.email, '@', 1), 'Resident'));
  RETURN NEW;
END $$;

-- Only admins may set is_admin
CREATE OR REPLACE FUNCTION public.guard_is_admin()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_admin() THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.is_admin := false;
  ELSIF NEW.is_admin IS DISTINCT FROM OLD.is_admin THEN
    RAISE EXCEPTION 'Only an admin can change admin access';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER profiles_guard_admin BEFORE INSERT OR UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_is_admin();

-- Bookings: the server sets owner, price and status
CREATE OR REPLACE FUNCTION public.guard_booking()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
DECLARE l listings%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;

  IF TG_OP = 'INSERT' THEN
    SELECT * INTO l FROM listings WHERE id = NEW.listing_id AND is_active;
    IF NOT FOUND THEN RAISE EXCEPTION 'Listing not available'; END IF;
    IF l.owner_id = NEW.renter_id THEN RAISE EXCEPTION 'You cannot book your own listing'; END IF;
    NEW.owner_id := l.owner_id;
    NEW.total_cents := l.daily_price_cents * (NEW.end_date - NEW.start_date + 1) + l.deposit_cents;
    NEW.status := 'pending';
    NEW.stripe_payment_intent_id := NULL;
    RETURN NEW;
  END IF;

  -- Only status may change from the app
  IF (to_jsonb(NEW) - 'status' - 'updated_at') IS DISTINCT FROM
     (to_jsonb(OLD) - 'status' - 'updated_at') THEN
    RAISE EXCEPTION 'Booking details cannot be changed';
  END IF;
  IF NEW.status = OLD.status THEN RETURN NEW; END IF;
  IF public.is_admin() AND NEW.status = 'cancelled' THEN RETURN NEW; END IF;
  IF auth.uid() = OLD.owner_id AND OLD.status = 'pending'
     AND NEW.status IN ('approved', 'declined') THEN RETURN NEW; END IF;
  IF auth.uid() = OLD.renter_id AND OLD.status IN ('pending', 'approved')
     AND NEW.status = 'cancelled' THEN RETURN NEW; END IF;
  RAISE EXCEPTION 'Status change % to % is not allowed', OLD.status, NEW.status;
END $$;
CREATE TRIGGER bookings_guard BEFORE INSERT OR UPDATE ON bookings
  FOR EACH ROW EXECUTE FUNCTION public.guard_booking();

-- Societies and memberships
CREATE TABLE societies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  ward TEXT,
  city TEXT NOT NULL DEFAULT 'Pune',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  society_id UUID NOT NULL REFERENCES societies(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  flat TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'resident' CHECK (role IN ('resident', 'committee')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (society_id, user_id)
);
CREATE INDEX memberships_user_id_idx ON memberships(user_id);

-- For use in this and later (complaints) policies
CREATE OR REPLACE FUNCTION public.is_member(sid UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM memberships
    WHERE society_id = sid AND user_id = auth.uid() AND status = 'verified');
$$;
CREATE OR REPLACE FUNCTION public.is_committee(sid UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM memberships
    WHERE society_id = sid AND user_id = auth.uid()
      AND status = 'verified' AND role = 'committee');
$$;

-- Committee may verify or reject residents; only platform admins change roles
CREATE OR REPLACE FUNCTION public.guard_membership()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_admin() THEN RETURN NEW; END IF;
  IF (to_jsonb(NEW) - 'status') IS DISTINCT FROM (to_jsonb(OLD) - 'status')
     OR OLD.role = 'committee' THEN
    RAISE EXCEPTION 'Only a platform admin can make this change';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER memberships_guard BEFORE UPDATE ON memberships
  FOR EACH ROW EXECUTE FUNCTION public.guard_membership();

ALTER TABLE societies ENABLE ROW LEVEL SECURITY;
ALTER TABLE memberships ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Signed-in users list societies" ON societies
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage societies" ON societies
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "View own or managed memberships" ON memberships
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_committee(society_id) OR public.is_admin());
CREATE POLICY "Request to join" ON memberships
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND role = 'resident' AND status = 'pending');
CREATE POLICY "Committee verifies residents" ON memberships
  FOR UPDATE TO authenticated
  USING (public.is_committee(society_id) OR public.is_admin())
  WITH CHECK (public.is_committee(society_id) OR public.is_admin());
CREATE POLICY "Leave or remove" ON memberships
  FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

COMMIT;
