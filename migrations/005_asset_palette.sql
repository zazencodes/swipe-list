alter table assets add column palette jsonb check (role <> 'archive' or palette is null);
create index assets_palette_idx on assets using gin (palette);
