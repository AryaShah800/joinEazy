-- Sign-out ends a session on the server: its token id is refused until the token would have expired anyway.
CREATE TABLE revoked_tokens (
  jti        UUID PRIMARY KEY,
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX revoked_tokens_expires_at_idx ON revoked_tokens (expires_at);

-- From now on a submission counts only for students who were in the group when it was confirmed.
-- Existing members keep the credit they already see: a whole group moves back together, so the
-- order of joining, which decides who leads next, stays the same.
UPDATE group_members gm
SET joined_at = gm.joined_at - (latest.joined_at - first.acknowledged_at)
FROM (SELECT group_id, max(joined_at) AS joined_at FROM group_members GROUP BY group_id) latest,
     (SELECT group_id, min(acknowledged_at) AS acknowledged_at FROM submissions
      WHERE group_id IS NOT NULL GROUP BY group_id) first
WHERE latest.group_id = gm.group_id AND first.group_id = gm.group_id AND latest.joined_at > first.acknowledged_at;

UPDATE groups g SET created_at = m.joined_at
FROM (SELECT group_id, min(joined_at) AS joined_at FROM group_members GROUP BY group_id) m
WHERE m.group_id = g.id AND m.joined_at < g.created_at;
