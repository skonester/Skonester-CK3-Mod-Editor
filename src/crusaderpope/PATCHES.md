# Local patches to CrusaderPope code

Everything under `src/crusaderpope/` is CrusaderPope's code, copied verbatim from
upstream (`src/<path>` there is `src/crusaderpope/<path>` here) so a new release
syncs by copying the same files over. The few lines that had to change are listed
here: re-apply them after a sync, or drop them once upstream no longer needs them.

| File | Change | Why |
| --- | --- | --- |
| `main/shaders/pool.ts` | `p.reject(err)` → `p.reject(err as Error)` in the worker `'error'` handler | Skonester's `@types/node` (26) types a worker error as `unknown`; upstream builds against 22 |
| `main/indexer/schema.ts` | 1.21 "Florin" databases: `PREFIX_TYPES` gains the game's new database links (`district_type`, `holding_type`, `title_type`, `trade_good_type`, `trade_good_category`, `toll_level`) and ones it lacked (`rite_type`, `holy_site_type`, `casus_belli_type`, `men_at_arms`); `CONTEXT_RULES` links holdings, districts and trade goods (`holding`, `has_holding_type`, `can_hold_holding_type`, `primary_district`, `unlocked_by`, `district.type`, `province_has_district`, `trade_good` …); `CONTEXT_ONLY_TYPES` gains the 1.21 graphics/pattern databases named after what they dress | Upstream (CrusaderPope 0.2.0) stops at 1.20; its author has been inactive since, so Skonester keeps the schema current itself (checked against ck3-mod-base 1.21.2 and the game's `event_targets.log`) |
| `main/map/layers/land.ts` | The `development` layer also reads `change_prosperity_level` and `DEFAULT_COUNTY_PROSPERITY`, and is labelled Prosperity | 1.21 renamed Development to Prosperity: vanilla 1.21.2 title history has no `change_development_level` left (its 223 lines became `change_prosperity_level`), so the layer showed every county at 0 |
| `main/map/edit.ts` | The `development` history edit writes `change_prosperity_level` (and still edits a `change_development_level` an entry has) | Same rename: a map edit wrote a key 1.21 no longer reads |
| `main/describe/describer.ts` | `change_prosperity_progress` and `change_prosperity_level` read as amounts, like their Development predecessors | 1.21's Prosperity effects otherwise read as raw script in the reader |
| `main/indexer/override.ts` | `eolOf` returns the line end most of a file's lines use, not CRLF as soon as one line has it | Mods often mix line ends (Lady Barbara's events are 96% LF with a few CRLF lines): an in-place edit rewrote the whole edited block in CRLF, so a modder's diff showed every line of it changed. Files of one line-end style are unaffected |
| `main/portraits/modifiers.ts` | `History.facts` with no date asked: a character not alive at the 1066 bookmark is read at the bookmark nearest it (`common/bookmarks/bookmarks` start dates, `bookmarkStarts`) that finds them grown up (16); with none, the old rule (their death, or 30 years after birth) | A mod's character made for another bookmark showed at their death: Lady Barbara's 867 copy (born 847, dead 922) got a 75-year-old portrait. In vanilla 1.21.2 this moves 15,281 of 81,662 characters (none alive in 1066) to the 867 or 1178 start they're played at; portraits aged 70+ fall from 1,395 to 374 |
