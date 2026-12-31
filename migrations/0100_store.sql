-- One workspace is one store. Money is whole cents. No patient's name is kept anywhere.
create table store (
  id text primary key, workspace_id text not null unique references organization(id) on delete cascade,
  steps text not null, least integer not null, round integer not null, max_age integer not null, same integer not null, zone text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')), updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create table plan (
  id text primary key, workspace_id text not null references organization(id) on delete cascade,
  name text not null collate nocase, kind text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')), updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')), unique (workspace_id, name)
);
-- unit is the cost of one tablet, milliliter or gram in hundred-thousandths of a dollar.
create table cost (
  id text primary key, workspace_id text not null references organization(id) on delete cascade,
  ndc text not null, drug text not null default '', unit integer not null, as_of text not null, source text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')), updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')), unique (workspace_id, ndc, source, as_of)
);
create table fill (
  id text primary key, workspace_id text not null references organization(id) on delete cascade, plan_id text not null references plan(id),
  rx text not null, filled text not null, ndc text not null, drug text not null, qty real not null,
  copay integer, plan_pays integer, cost integer, usual integer, controlled integer not null default 0,
  asked text not null default '', asked_at text not null default '',
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')), updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')), unique (workspace_id, rx, filled)
);
create index fill_day on fill (workspace_id, filled);
create index fill_plan on fill (workspace_id, plan_id);
create index fill_ndc on fill (workspace_id, ndc);
create table remit (
  id text primary key, workspace_id text not null references organization(id) on delete cascade, plan_id text not null references plan(id) on delete cascade,
  rx text not null, filled text not null, said integer not null, paid integer not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')), unique (workspace_id, plan_id, rx, filled)
);
create index remit_day on remit (workspace_id, filled);
-- What a named person wrote down, with the amounts they were looking at.
create table choice (
  id text primary key, workspace_id text not null references organization(id) on delete cascade, fill_id text not null unique references fill(id) on delete cascade,
  picked text not null, decided_by text not null, decided_on text not null, told text not null default '',
  copay integer not null, plan_pays integer not null, cost integer not null, later integer not null, claim_keeps integer not null, cash_price integer not null, cash_keeps integer not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')), updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index choice_day on choice (workspace_id, decided_on);
