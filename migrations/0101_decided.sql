-- The first time a decision was written on a fill. It stays when the decision is taken back. From then on only an owner can delete the fill.
alter table fill add column decided_at text;
-- A decision that was taken back is only in the history.
update fill set decided_at = (select min(at) from (
  select c.created_at at from choice c where c.fill_id = fill.id
  union all
  select a.at from audit a where a.workspace_id = fill.workspace_id and a.action = 'choice.undone' and json_valid(a.before) and json_extract(a.before, '$.fill_id') = fill.id
));
create trigger fill_decided after insert on choice begin
  update fill set decided_at = new.created_at where id = new.fill_id and decided_at is null;
end;
create trigger fill_stays_decided before update of decided_at on fill when old.decided_at is not null and new.decided_at is not old.decided_at begin
  select raise(abort, 'The mark of a decision is never changed');
end;
