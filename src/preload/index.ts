import { contextBridge, ipcRenderer } from 'electron'
import type {
  AppSettings,
  CharacterDetail,
  CharacterSummary,
  CultureData,
  CulturePatch,
  DetectionResult,
  DirValidation,
  DnaPasteInfo,
  DynastyData,
  DynastyFiles,
  DynastyPatch,
  EditorInfo,
  EntityReferences,
  FaithPatch,
  FaithHistoryEntry,
  FaithHistoryFields,
  FaithHistoryPatch,
  FaithHistoryPreview,
  FaithHistoryTarget,
  HousePatch,
  IndexStatus,
  ModFonts,
  ModInfo,
  NewCulture,
  NewDynasty,
  NewFaith,
  NewHouse,
  NewReligion,
  NewRite,
  NewTitle,
  RefKind,
  RefLocation,
  ReferenceData,
  ReligionData,
  ReligionPatch,
  RitePatch,
  SaveResult,
  TitleData,
  TitleDetail,
  TitleHistoryEntry,
  TitleHistoryEntryPatch,
  TitlePatch,
  UndoResult,
  UndoStep,
  ModListEntry,
  ModsState,
  NewModRequest,
  WriteListResult,
  DuplicateEntryRequest,
  EntityDetail,
  EntryText,
  LineSource,
  NewEntryPlan,
  NewEntryRequest,
  NewEntryResult,
  OverridePlan,
  OverrideRequest,
  OverrideResult,
  ScriptEditRequest,
  ScriptEditResult,
  ScriptText,
  ModContentType
} from '@shared/types'
import type {
  IndexStatus as CpIndexStatus,
  RendererApi as CrusaderPopeApi
} from '../crusaderpope/shared/api'

const api = {
  getFaithHistory: (
    gameDir: string | null,
    modPath: string | null,
    replacePaths: string[],
    faithId: string
  ): Promise<FaithHistoryEntry[]> =>
    ipcRenderer.invoke('ck3:getFaithHistory', gameDir, modPath, replacePaths, faithId),
  listFaithHistoryFiles: (modPath: string): Promise<string[]> =>
    ipcRenderer.invoke('ck3:listFaithHistoryFiles', modPath),
  prepareFaithHistoryScript: (
    script: string,
    patch?: Partial<FaithHistoryFields>
  ): Promise<FaithHistoryPreview> =>
    ipcRenderer.invoke('ck3:prepareFaithHistoryScript', script, patch),
  saveFaithHistoryEntry: (
    modPath: string,
    faithId: string,
    target: FaithHistoryTarget,
    patch: FaithHistoryPatch
  ): Promise<SaveResult> =>
    ipcRenderer.invoke('ck3:saveFaithHistoryEntry', modPath, faithId, target, patch),
  addFaithHistoryEntry: (
    modPath: string,
    file: string,
    faithId: string,
    patch: FaithHistoryPatch
  ): Promise<SaveResult> =>
    ipcRenderer.invoke('ck3:addFaithHistoryEntry', modPath, file, faithId, patch),
  deleteFaithHistoryEntry: (
    modPath: string,
    faithId: string,
    target: FaithHistoryTarget
  ): Promise<SaveResult> =>
    ipcRenderer.invoke('ck3:deleteFaithHistoryEntry', modPath, faithId, target),
  getSettings: (): Promise<AppSettings> => ipcRenderer.invoke('settings:get'),
  onSettingsChanged: (listener: (s: AppSettings) => void): (() => void) => {
    const handler = (_e: Electron.IpcRendererEvent, s: AppSettings): void => listener(s)
    ipcRenderer.on('settings:changed', handler)
    return () => ipcRenderer.removeListener('settings:changed', handler)
  },
  onModFilesChanged: (listener: (files: string[]) => void): (() => void) => {
    const handler = (_e: Electron.IpcRendererEvent, files: string[]): void => listener(files)
    ipcRenderer.on('mod:filesChanged', handler)
    return () => ipcRenderer.removeListener('mod:filesChanged', handler)
  },
  listUndo: (): Promise<UndoStep[]> => ipcRenderer.invoke('undo:list'),
  modsState: (): Promise<ModsState> => ipcRenderer.invoke('mods:state'),
  selectModList: (ref: string): Promise<ModsState> => ipcRenderer.invoke('mods:select', ref),
  saveModList: (list: { ref?: string; name: string; mods: ModListEntry[] }): Promise<ModsState> =>
    ipcRenderer.invoke('mods:saveList', list),
  deleteModList: (ref: string): Promise<ModsState> => ipcRenderer.invoke('mods:deleteList', ref),
  writeModList: (
    ref: string,
    target: 'launcher' | 'game',
    mods: ModListEntry[],
    opts?: { launcherClosed?: boolean }
  ): Promise<WriteListResult> => ipcRenderer.invoke('mods:writeList', ref, target, mods, opts),
  setActiveMod: (id: string | null): Promise<ModsState> => ipcRenderer.invoke('mods:setActive', id),
  createMod: (req: NewModRequest): Promise<ModsState> => ipcRenderer.invoke('mods:create', req),
  packMod: (id: string, overwrite?: boolean): Promise<{ file: string; files: number; exists?: boolean }> =>
    ipcRenderer.invoke('mods:pack', id, overwrite),
  unpackMod: (id: string): Promise<{ dir: string; files: number }> => ipcRenderer.invoke('mods:unpack', id),
  openModFolder: (id: string): Promise<void> => ipcRenderer.invoke('mods:openFolder', id),
  modThumbnail: (id: string): Promise<string | null> => ipcRenderer.invoke('mods:thumbnail', id),
  undo: (id?: number): Promise<UndoResult | null> => ipcRenderer.invoke('undo:undo', id),
  forgetUndo: (id: number): Promise<boolean> => ipcRenderer.invoke('undo:forget', id),
  onUndoChanged: (listener: (steps: UndoStep[]) => void): (() => void) => {
    const handler = (_e: Electron.IpcRendererEvent, steps: UndoStep[]): void => listener(steps)
    ipcRenderer.on('undo:changed', handler)
    return () => ipcRenderer.removeListener('undo:changed', handler)
  },
  setSettings: (patch: Partial<AppSettings>): Promise<AppSettings> =>
    ipcRenderer.invoke('settings:set', patch),

  detectPaths: (): Promise<DetectionResult> => ipcRenderer.invoke('ck3:detectPaths'),
  listMods: (modDir: string): Promise<ModInfo[]> => ipcRenderer.invoke('ck3:listMods', modDir),
  listCharacters: (modPath: string): Promise<CharacterSummary[]> =>
    ipcRenderer.invoke('ck3:listCharacters', modPath),
  getCharacter: (modPath: string, file: string, id: string): Promise<CharacterDetail | null> =>
    ipcRenderer.invoke('ck3:getCharacter', modPath, file, id),
  saveCharacter: (
    modPath: string,
    file: string,
    originalId: string,
    detail: CharacterDetail
  ): Promise<SaveResult> =>
    ipcRenderer.invoke('ck3:saveCharacter', modPath, file, originalId, detail),
  listCharacterFiles: (modPath: string): Promise<string[]> =>
    ipcRenderer.invoke('ck3:listCharacterFiles', modPath),
  getDnaPasteInfo: (modPath: string, file: string, id: string): Promise<DnaPasteInfo> =>
    ipcRenderer.invoke('ck3:getDnaPasteInfo', modPath, file, id),
  applyRulerDesignerDna: (
    gameDir: string | null,
    modPath: string,
    replacePaths: string[],
    file: string,
    id: string,
    paste: string,
    dnaFile: string,
    modifierFile: string | null
  ): Promise<SaveResult> =>
    ipcRenderer.invoke(
      'ck3:applyRulerDesignerDna',
      gameDir,
      modPath,
      replacePaths,
      file,
      id,
      paste,
      dnaFile,
      modifierFile
    ),
  createCharacter: (modPath: string, file: string, detail: CharacterDetail): Promise<SaveResult> =>
    ipcRenderer.invoke('ck3:createCharacter', modPath, file, detail),
  getDynastyData: (
    gameDir: string | null,
    modPath: string | null,
    replacePaths: string[]
  ): Promise<DynastyData> =>
    ipcRenderer.invoke('ck3:getDynastyData', gameDir, modPath, replacePaths),
  saveDynasty: (
    modPath: string,
    file: string,
    id: string,
    patch: DynastyPatch
  ): Promise<SaveResult> => ipcRenderer.invoke('ck3:saveDynasty', modPath, file, id, patch),
  saveHouse: (modPath: string, file: string, id: string, patch: HousePatch): Promise<SaveResult> =>
    ipcRenderer.invoke('ck3:saveHouse', modPath, file, id, patch),
  getCultureData: (
    gameDir: string | null,
    modPath: string | null,
    replacePaths: string[]
  ): Promise<CultureData> =>
    ipcRenderer.invoke('ck3:getCultureData', gameDir, modPath, replacePaths),
  saveCulture: (
    gameDir: string | null,
    modPath: string,
    replacePaths: string[],
    file: string,
    id: string,
    patch: CulturePatch
  ): Promise<SaveResult> =>
    ipcRenderer.invoke('ck3:saveCulture', gameDir, modPath, replacePaths, file, id, patch),
  listDynastyFiles: (modPath: string): Promise<DynastyFiles> =>
    ipcRenderer.invoke('ck3:listDynastyFiles', modPath),
  createDynasty: (modPath: string, file: string, def: NewDynasty): Promise<SaveResult> =>
    ipcRenderer.invoke('ck3:createDynasty', modPath, file, def),
  createHouse: (modPath: string, file: string, def: NewHouse): Promise<SaveResult> =>
    ipcRenderer.invoke('ck3:createHouse', modPath, file, def),
  getReligionData: (
    gameDir: string | null,
    modPath: string | null,
    replacePaths: string[]
  ): Promise<ReligionData> =>
    ipcRenderer.invoke('ck3:getReligionData', gameDir, modPath, replacePaths),
  saveFaith: (
    modPath: string,
    file: string,
    religionId: string,
    faithId: string,
    patch: FaithPatch
  ): Promise<SaveResult> =>
    ipcRenderer.invoke('ck3:saveFaith', modPath, file, religionId, faithId, patch),
  saveReligion: (
    modPath: string,
    file: string,
    religionId: string,
    patch: ReligionPatch
  ): Promise<SaveResult> =>
    ipcRenderer.invoke('ck3:saveReligion', modPath, file, religionId, patch),
  listReligionFiles: (modPath: string): Promise<string[]> =>
    ipcRenderer.invoke('ck3:listReligionFiles', modPath),
  createReligion: (modPath: string, file: string, def: NewReligion): Promise<SaveResult> =>
    ipcRenderer.invoke('ck3:createReligion', modPath, file, def),
  createFaith: (modPath: string, religionId: string, def: NewFaith): Promise<SaveResult> =>
    ipcRenderer.invoke('ck3:createFaith', modPath, religionId, def),
  listRiteFiles: (modPath: string): Promise<string[]> =>
    ipcRenderer.invoke('ck3:listRiteFiles', modPath),
  createRite: (modPath: string, file: string, def: NewRite): Promise<SaveResult> =>
    ipcRenderer.invoke('ck3:createRite', modPath, file, def),
  saveRite: (modPath: string, file: string, id: string, patch: RitePatch): Promise<SaveResult> =>
    ipcRenderer.invoke('ck3:saveRite', modPath, file, id, patch),
  getTitleData: (
    gameDir: string | null,
    modPath: string | null,
    replacePaths: string[]
  ): Promise<TitleData> => ipcRenderer.invoke('ck3:getTitleData', gameDir, modPath, replacePaths),
  getTitle: (
    gameDir: string | null,
    modPath: string | null,
    replacePaths: string[],
    id: string
  ): Promise<TitleDetail | null> =>
    ipcRenderer.invoke('ck3:getTitle', gameDir, modPath, replacePaths, id),
  saveTitle: (modPath: string, file: string, id: string, patch: TitlePatch): Promise<SaveResult> =>
    ipcRenderer.invoke('ck3:saveTitle', modPath, file, id, patch),
  listTitleFiles: (modPath: string): Promise<string[]> =>
    ipcRenderer.invoke('ck3:listTitleFiles', modPath),
  createTitle: (modPath: string, def: NewTitle): Promise<SaveResult> =>
    ipcRenderer.invoke('ck3:createTitle', modPath, def),
  getTitleHistory: (
    gameDir: string | null,
    modPath: string | null,
    replacePaths: string[],
    titleId: string
  ): Promise<TitleHistoryEntry[]> =>
    ipcRenderer.invoke('ck3:getTitleHistory', gameDir, modPath, replacePaths, titleId),
  listTitleHistoryFiles: (modPath: string): Promise<string[]> =>
    ipcRenderer.invoke('ck3:listTitleHistoryFiles', modPath),
  saveTitleHistoryEntry: (
    modPath: string,
    file: string,
    titleId: string,
    titleBlock: number,
    index: number,
    patch: TitleHistoryEntryPatch
  ): Promise<SaveResult> =>
    ipcRenderer.invoke(
      'ck3:saveTitleHistoryEntry',
      modPath,
      file,
      titleId,
      titleBlock,
      index,
      patch
    ),
  addTitleHistoryEntry: (
    modPath: string,
    file: string,
    titleId: string,
    patch: TitleHistoryEntryPatch
  ): Promise<SaveResult> =>
    ipcRenderer.invoke('ck3:addTitleHistoryEntry', modPath, file, titleId, patch),
  deleteTitleHistoryEntry: (
    modPath: string,
    file: string,
    titleId: string,
    titleBlock: number,
    index: number
  ): Promise<SaveResult> =>
    ipcRenderer.invoke('ck3:deleteTitleHistoryEntry', modPath, file, titleId, titleBlock, index),
  getFaithIcons: (
    gameDir: string | null,
    modPath: string | null,
    replacePaths: string[],
    icons: string[]
  ): Promise<Record<string, string | null>> =>
    ipcRenderer.invoke('ck3:getFaithIcons', gameDir, modPath, replacePaths, icons),
  listFaithIcons: (
    gameDir: string | null,
    modPath: string | null,
    replacePaths: string[]
  ): Promise<string[]> => ipcRenderer.invoke('ck3:listFaithIcons', gameDir, modPath, replacePaths),
  listCultureFiles: (modPath: string): Promise<string[]> =>
    ipcRenderer.invoke('ck3:listCultureFiles', modPath),
  createCulture: (modPath: string, file: string, def: NewCulture): Promise<SaveResult> =>
    ipcRenderer.invoke('ck3:createCulture', modPath, file, def),
  getTraitIcons: (
    gameDir: string | null,
    modPath: string | null,
    replacePaths: string[],
    traits: string[]
  ): Promise<Record<string, string | null>> =>
    ipcRenderer.invoke('ck3:getTraitIcons', gameDir, modPath, replacePaths, traits),
  getFlatIcons: (
    gameDir: string | null,
    modPath: string | null,
    replacePaths: string[],
    names: string[]
  ): Promise<Record<string, string | null>> =>
    ipcRenderer.invoke('ck3:getFlatIcons', gameDir, modPath, replacePaths, names),
  getSkillIcons: (
    gameDir: string | null,
    modPath: string | null,
    replacePaths: string[],
    skills: string[]
  ): Promise<Record<string, string | null>> =>
    ipcRenderer.invoke('ck3:getSkillIcons', gameDir, modPath, replacePaths, skills),
  getCoatsOfArms: (
    gameDir: string | null,
    modPath: string | null,
    replacePaths: string[],
    ids: string[]
  ): Promise<Record<string, string | null>> =>
    ipcRenderer.invoke('ck3:getCoatsOfArms', gameDir, modPath, replacePaths, ids),
  getReferenceData: (
    gameDir: string | null,
    modPath: string | null,
    replacePaths: string[]
  ): Promise<ReferenceData> =>
    ipcRenderer.invoke('ck3:getReferenceData', gameDir, modPath, replacePaths),
  locateRef: (
    gameDir: string | null,
    modPath: string | null,
    replacePaths: string[],
    kind: RefKind,
    id: string
  ): Promise<RefLocation | null> =>
    ipcRenderer.invoke('ck3:locateRef', gameDir, modPath, replacePaths, kind, id),
  getModFonts: (
    gameDir: string | null,
    modPath: string | null,
    replacePaths: string[]
  ): Promise<ModFonts | null> =>
    ipcRenderer.invoke('ck3:getModFonts', gameDir, modPath, replacePaths),
  validateGameDir: (dir: string): Promise<DirValidation> =>
    ipcRenderer.invoke('ck3:validateGameDir', dir),
  validateModDir: (dir: string): Promise<DirValidation> =>
    ipcRenderer.invoke('ck3:validateModDir', dir),

  ensureGameIndex: (
    gameDir: string | null,
    mod: ModInfo | null,
    enabled: boolean,
    force?: boolean
  ): Promise<IndexStatus> => ipcRenderer.invoke('index:ensure', gameDir, mod, enabled, force),
  getGameIndexStatus: (): Promise<IndexStatus> => ipcRenderer.invoke('index:status'),
  onGameIndexStatus: (listener: (status: IndexStatus) => void): (() => void) => {
    const handler = (_e: Electron.IpcRendererEvent, status: IndexStatus): void => listener(status)
    ipcRenderer.on('index:status', handler)
    return () => ipcRenderer.removeListener('index:status', handler)
  },
  getReferences: (
    type: string,
    name: string,
    limit?: number,
    full?: { direction: 'incoming' | 'outgoing'; type: string }
  ): Promise<EntityReferences | null> =>
    ipcRenderer.invoke('index:references', type, name, limit, full),
  getEntryDetail: (type: string, name: string): Promise<EntityDetail | null> =>
    ipcRenderer.invoke('index:detail', type, name),
  getEntryTexts: (type: string, name: string): Promise<EntryText[] | null> =>
    ipcRenderer.invoke('index:entryTexts', type, name),
  getModContents: (modId: string): Promise<ModContentType[]> =>
    ipcRenderer.invoke('index:modContents', modId),
  scriptText: (at: LineSource): Promise<ScriptText> => ipcRenderer.invoke('mods:scriptText', at),
  editScript: (req: ScriptEditRequest): Promise<ScriptEditResult> =>
    ipcRenderer.invoke('mods:editScript', req),
  editLoc: (key: string, text: string): Promise<ScriptEditResult> =>
    ipcRenderer.invoke('mods:editLoc', key, text),
  overridePlan: (type: string, name: string): Promise<OverridePlan> =>
    ipcRenderer.invoke('mods:overridePlan', type, name),
  overrideEntry: (req: OverrideRequest): Promise<OverrideResult> =>
    ipcRenderer.invoke('mods:override', req),
  newEntryPlan: (type: string): Promise<NewEntryPlan> =>
    ipcRenderer.invoke('mods:newEntryPlan', type),
  createEntry: (req: NewEntryRequest): Promise<NewEntryResult> =>
    ipcRenderer.invoke('mods:createEntry', req),
  duplicateEntry: (req: DuplicateEntryRequest): Promise<NewEntryResult> =>
    ipcRenderer.invoke('mods:duplicateEntry', req),
  getBookmarkDates: (): Promise<string[]> => ipcRenderer.invoke('index:bookmarkDates'),

  detectEditors: (): Promise<EditorInfo[]> => ipcRenderer.invoke('editor:detect'),
  openInEditor: (file: string, line?: number): Promise<SaveResult> =>
    ipcRenderer.invoke('editor:open', file, line),

  pickDirectory: (title: string, kind: 'game' | 'mod'): Promise<string | null> =>
    ipcRenderer.invoke('dialog:pickDirectory', title, kind),
  pickEditor: (): Promise<string | null> => ipcRenderer.invoke('dialog:pickEditor')
}

export type Ck3ToolsApi = typeof api

contextBridge.exposeInMainWorld('ck3tools', api)

/**
 * CrusaderPope's renderer bridge (`window.api`, its RendererApi): the part of
 * it that its ported 3D and map code (src/crusaderpope/renderer) calls, on the
 * same IPC channels its own preload uses — so that code runs unchanged.
 */
const crusaderPopeApi = {
  status: () => ipcRenderer.invoke('index:status'),
  onStatus: (cb: (s: CpIndexStatus) => void) => {
    const listener = (_e: Electron.IpcRendererEvent, s: CpIndexStatus): void => cb(s)
    ipcRenderer.on('index:status', listener)
    return () => ipcRenderer.removeListener('index:status', listener)
  },
  portrait: (type, name, opts) => ipcRenderer.invoke('index:portrait', type, name, opts),
  portraitReport: (type, name, opts) =>
    ipcRenderer.invoke('index:portraitReport', type, name, opts),
  shader: (req) => ipcRenderer.invoke('index:shader', req),
  shaderPrograms: () => ipcRenderer.invoke('index:shaderPrograms'),
  textureData: (path, maxSize) => ipcRenderer.invoke('index:textureData', path, maxSize),
  logShader: (entry) => ipcRenderer.invoke('log:shader', entry),
  coatOfArms: (kind, key, date) => ipcRenderer.invoke('index:coatOfArms', kind, key, date),
  fileFolders: (type) => ipcRenderer.invoke('index:fileFolders', type),
  filesIn: (type, folder) => ipcRenderer.invoke('index:filesIn', type, folder),
  modelFolder: (folder) => ipcRenderer.invoke('index:modelFolder', folder),
  modelInfo: (path) => ipcRenderer.invoke('index:modelInfo', path),
  modelGeometry: (path, pdxmesh) => ipcRenderer.invoke('index:modelGeometry', path, pdxmesh),
  textureUsers: (path) => ipcRenderer.invoke('index:textureUsers', path),
  mapInfo: (date) => ipcRenderer.invoke('index:mapInfo', date),
  mapStatic: () => ipcRenderer.invoke('index:mapStatic'),
  mapDated: (date) => ipcRenderer.invoke('index:mapDated', date),
  mapTerrain: () => ipcRenderer.invoke('index:mapTerrain'),
  mapOverlays: () => ipcRenderer.invoke('index:mapOverlays'),
  mapCharacters: (q, date) => ipcRenderer.invoke('index:mapCharacters', q, date),
  searchCharacters: (q, limit) => ipcRenderer.invoke('index:searchCharacters', q, limit),
  exportModel: (path, pdxmesh) => ipcRenderer.invoke('model:export', path, pdxmesh),
  importModelPlan: (path, pdxmesh) => ipcRenderer.invoke('model:importPlan', path, pdxmesh),
  importModel: (path, pdxmesh) => ipcRenderer.invoke('model:import', path, pdxmesh),
  revealFile: (absPath) => ipcRenderer.invoke('shell:revealFile', absPath),
  card: (type, name) => ipcRenderer.invoke('index:card', type, name),
  story: (type, name) => ipcRenderer.invoke('index:story', type, name),
  tooltip: (type, name) => ipcRenderer.invoke('index:tooltip', type, name),
  usageAll: (type, name, userType) => ipcRenderer.invoke('index:usageAll', type, name, userType),
  dnaEditor: (type, name) => ipcRenderer.invoke('index:dnaEditor', type, name),
  saveDna: (req) => ipcRenderer.invoke('mods:saveDna', req),
  mapEdit: (req) => ipcRenderer.invoke('mods:mapEdit', req),
  list: (type) => ipcRenderer.invoke('index:list', type),
  types: () => ipcRenderer.invoke('index:types'),
  typeDoc: (type) => ipcRenderer.invoke('index:typeDoc', type),
  search: (q, opts) => ipcRenderer.invoke('index:search', q, opts),
  graph: (type, name, opts) => ipcRenderer.invoke('index:graph', type, name, opts),
  characterFilter: (filter) => ipcRenderer.invoke('index:characterFilter', filter),
  characterFacets: () => ipcRenderer.invoke('index:characterFacets'),
  exportAsset: (path, as, pdxmesh) => ipcRenderer.invoke('asset:export', path, as, pdxmesh),
  assetOverride: (path, pdxmesh) => ipcRenderer.invoke('asset:override', path, pdxmesh),
  removeAssetOverride: (path, pdxmesh) =>
    ipcRenderer.invoke('asset:removeOverride', path, pdxmesh),
  pickImage: (title) => ipcRenderer.invoke('asset:pickImage', title),
  replaceAsset: (path, pdxmesh, source) =>
    ipcRenderer.invoke('asset:replace', path, pdxmesh, source)
} satisfies Partial<CrusaderPopeApi>

contextBridge.exposeInMainWorld('api', crusaderPopeApi)
