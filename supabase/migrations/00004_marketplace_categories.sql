-- Migrate listings.category from enum to text and expand to new categories

-- Step 1: Add a temporary text column
ALTER TABLE listings ADD COLUMN category_text TEXT;

-- Step 2: Map old enum values to new category names
UPDATE listings SET category_text = CASE category::text
  WHEN 'tools'       THEN 'Tools & DIY'
  WHEN 'kitchen'     THEN 'Kitchen & Dining'
  WHEN 'electronics' THEN 'Electronics'
  WHEN 'furniture'   THEN 'Furniture'
  WHEN 'outdoor'     THEN 'Gardening'
  WHEN 'other'       THEN 'Others'
  ELSE 'Others'
END;

-- Step 3: Drop old enum column
ALTER TABLE listings DROP COLUMN category;

-- Step 4: Rename new column to category
ALTER TABLE listings RENAME COLUMN category_text TO category;

-- Step 5: Add NOT NULL constraint
ALTER TABLE listings ALTER COLUMN category SET NOT NULL;
ALTER TABLE listings ALTER COLUMN category SET DEFAULT 'Others';

-- Step 6: Drop the old enum type (no longer needed)
DROP TYPE IF EXISTS listing_category;

-- Step 7: Drop old index and create new one
DROP INDEX IF EXISTS listings_category_idx;
CREATE INDEX listings_category_idx ON listings(category);
