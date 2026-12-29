-- 00007: complaints, comments, status history and photos, visible only within a society.
BEGIN;

CREATE TABLE complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  society_id UUID NOT NULL REFERENCES societies(id) ON DELETE CASCADE,
  reporter_id UUID NOT NULL REFERENCES profiles(id),
  title TEXT NOT NULL CHECK (char_length(trim(title)) > 0),
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'other' CHECK (category IN
    ('water','plumbing','drainage','electricity','cleanliness','security','parking','noise','other')),
  status TEXT NOT NULL DEFAULT 'reported' CHECK (status IN
    ('reported','assigned','in_progress','resolved','confirmed')),
  assigned_to UUID REFERENCES profiles(id),
  due_date DATE,
  cost_paise BIGINT CHECK (cost_paise >= 0),
  households_affected INTEGER NOT NULL DEFAULT 1 CHECK (households_affected > 0),
  image_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX complaints_society_idx ON complaints(society_id, status);

CREATE TABLE complaint_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES profiles(id),
  body TEXT NOT NULL CHECK (char_length(trim(body)) > 0),
  by_committee BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX complaint_comments_complaint_idx ON complaint_comments(complaint_id);

CREATE TABLE complaint_history (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  complaint_id UUID NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  changed_by UUID,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX complaint_history_complaint_idx ON complaint_history(complaint_id);

CREATE OR REPLACE FUNCTION public.guard_complaint()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
DECLARE committee BOOLEAN; reporter BOOLEAN;
BEGIN
  IF TG_OP = 'UPDATE' THEN NEW.updated_at := now(); END IF;
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.status := 'reported';
    NEW.assigned_to := NULL; NEW.due_date := NULL; NEW.cost_paise := NULL;
    NEW.households_affected := 1;
    NEW.created_at := now(); NEW.updated_at := now();
    RETURN NEW;
  END IF;

  committee := public.is_committee(OLD.society_id);
  reporter := OLD.reporter_id = auth.uid() AND public.is_member(OLD.society_id);

  IF (NEW.id, NEW.society_id, NEW.reporter_id, NEW.created_at) IS DISTINCT FROM
     (OLD.id, OLD.society_id, OLD.reporter_id, OLD.created_at) THEN
    RAISE EXCEPTION 'These fields cannot be changed';
  END IF;

  IF (NEW.title, NEW.description, NEW.image_path) IS DISTINCT FROM
     (OLD.title, OLD.description, OLD.image_path)
     AND NOT (reporter AND OLD.status = 'reported') THEN
    RAISE EXCEPTION 'Only the reporter can edit this, before it is assigned';
  END IF;

  IF (NEW.category, NEW.assigned_to, NEW.due_date, NEW.cost_paise, NEW.households_affected)
     IS DISTINCT FROM
     (OLD.category, OLD.assigned_to, OLD.due_date, OLD.cost_paise, OLD.households_affected)
     AND NOT committee THEN
    RAISE EXCEPTION 'Only the committee can change this';
  END IF;

  IF NEW.assigned_to IS DISTINCT FROM OLD.assigned_to AND NEW.assigned_to IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM memberships m WHERE m.user_id = NEW.assigned_to
       AND m.society_id = OLD.society_id AND m.role = 'committee' AND m.status = 'verified') THEN
    RAISE EXCEPTION 'Assignee must be on this society''s committee';
  END IF;

  IF NEW.status <> OLD.status THEN
    -- Reporter confirms or reopens a fix; committee handles the other steps
    IF NOT (
      (reporter AND OLD.status = 'resolved' AND NEW.status IN ('confirmed','in_progress'))
      OR (committee AND OLD.status <> 'confirmed' AND NEW.status <> 'confirmed')
    ) THEN
      RAISE EXCEPTION 'Status change % to % is not allowed', OLD.status, NEW.status;
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER complaints_guard BEFORE INSERT OR UPDATE ON complaints
  FOR EACH ROW EXECUTE FUNCTION public.guard_complaint();

CREATE OR REPLACE FUNCTION public.log_complaint_status()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' OR NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO complaint_history (complaint_id, status, changed_by)
    VALUES (NEW.id, NEW.status, auth.uid());
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER complaints_log AFTER INSERT OR UPDATE ON complaints
  FOR EACH ROW EXECUTE FUNCTION public.log_complaint_status();

CREATE OR REPLACE FUNCTION public.set_comment_flags()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    NEW.by_committee := COALESCE((SELECT public.is_committee(society_id)
      FROM complaints WHERE id = NEW.complaint_id), false);
    NEW.created_at := now();
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER complaint_comments_flags BEFORE INSERT ON complaint_comments
  FOR EACH ROW EXECUTE FUNCTION public.set_comment_flags();

ALTER TABLE complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE complaint_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE complaint_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members view" ON complaints FOR SELECT TO authenticated
  USING (public.is_member(society_id));
CREATE POLICY "Members report" ON complaints FOR INSERT TO authenticated
  WITH CHECK (public.is_member(society_id) AND reporter_id = auth.uid());
CREATE POLICY "Reporter or committee update" ON complaints FOR UPDATE TO authenticated
  USING (public.is_member(society_id) AND (reporter_id = auth.uid() OR public.is_committee(society_id)));
-- No delete policy: complaints stay on record.

CREATE POLICY "Members read comments" ON complaint_comments FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM complaints c WHERE c.id = complaint_id AND public.is_member(c.society_id)));
CREATE POLICY "Members comment" ON complaint_comments FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid() AND EXISTS
    (SELECT 1 FROM complaints c WHERE c.id = complaint_id AND public.is_member(c.society_id)));

CREATE POLICY "Members read history" ON complaint_history FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM complaints c WHERE c.id = complaint_id AND public.is_member(c.society_id)));

-- Private photo bucket. Upload path: <society_id>/<user_id>/<file>
INSERT INTO storage.buckets (id, name, public)
VALUES ('complaint-images', 'complaint-images', false) ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Members view complaint photos" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'complaint-images' AND EXISTS (SELECT 1 FROM public.memberships m
    WHERE m.user_id = auth.uid() AND m.status = 'verified'
      AND m.society_id::text = (storage.foldername(name))[1]));
CREATE POLICY "Members upload complaint photos" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'complaint-images'
    AND (storage.foldername(name))[2] = auth.uid()::text
    AND EXISTS (SELECT 1 FROM public.memberships m
      WHERE m.user_id = auth.uid() AND m.status = 'verified'
        AND m.society_id::text = (storage.foldername(name))[1]));

COMMIT;
