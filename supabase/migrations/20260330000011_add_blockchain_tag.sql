DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'event_tags_tag_check'
  ) THEN
    ALTER TABLE event_tags DROP CONSTRAINT event_tags_tag_check;
  END IF;
END $$;

ALTER TABLE event_tags
  ADD CONSTRAINT event_tags_tag_check
  CHECK (
    tag IN (
      'deep-tech',
      'green-tech',
      'creative-tech',
      'fintech',
      'founder',
      'meetup',
      'workshop',
      'conference',
      'ai',
      'free',
      'bristol',
      'networking',
      'talks',
      'cyber',
      'hiring',
      'awards',
      'blockchain'
    )
  );
