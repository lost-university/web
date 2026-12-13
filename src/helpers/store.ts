import { createStore } from 'vuex'
import { AccreditedModule, Category, Focus, Module, Semester } from './types';
import { SemesterInfo } from './semester-info';
import { getColorClassForCategoryId } from '../helpers/color-helper';

// TODO: change
const BASE_URL = 'https://raw.githubusercontent.com/lost-university/data/refs/heads/additional-courses-E-DD/data';
// const BASE_URL = 'https://raw.githubusercontent.com/lost-university/data/main/data';
const ROUTE_MODULES = '/modules.json';
const ROUTE_CATEGORIES = '/categories.json';
const ROUTE_FOCUSES = '/focuses.json';

export type Studienordnung = '21' | '23' | 'E21' | 'E24' | 'DD24';

export const store = createStore({
  state () {
    return {
      modules: [] as Module[],
      accreditedModules: [] as AccreditedModule[],
      categories: [] as Category[],
      semesters: [] as Semester[],
      focuses: [] as Focus[],
      startSemester: undefined as SemesterInfo | undefined,
      studienordnung: '21' as Studienordnung,
      validationEnabled: true,
    }
  },
  getters: {
    modules: state => state.modules,
    semesters: state => state.semesters,
    categories: state => state.categories,
    accreditedModules: state => state.accreditedModules,
    focuses: state => state.focuses,
    moduleMap: state => {
      const map = new Map<string, Module>();
      state.modules.forEach(m => map.set(m.id, m));
      return map;
    },
    allPlannedModuleIds: state => state.semesters
      .flatMap(semester => semester.moduleIds)
      .concat(state.accreditedModules.map(m => m.moduleId))
      .filter((id): id is string => !!id),
    allPlannedModuleIdsSet: (_state, getters) => {
      return new Set<string>(getters.allPlannedModuleIds);
    },
    totalPlannedEcts: (_state, getters) => getPlannedEcts(undefined, getters.enrichedSemesters, getters.startSemester),
    totalEarnedEcts: (_state, getters) =>
      getEarnedEcts(undefined, getters.enrichedSemesters, getters.startSemester, getters.accreditedModules),
    startSemester: state => state.startSemester,
    studienordnung: state => state.studienordnung,
    validationEnabled: state => state.validationEnabled,
    numberOfHardValidationProblems: state =>
      state.modules.map(m => m.validationInfo).filter(f => f?.severity === 'hard').length,
    hardValidationProblemsByType: state => type =>
      state.modules.map(m => m.validationInfo).filter(f => f?.severity === 'hard' && f?.type === type),
    enrichedSemesters: (state, getters) => {
      const map = getters.moduleMap as Map<string, Module>;
      return state.semesters.map(semester => ({
        ...semester,
        modules: semester.moduleIds.map(id => map.get(id)).filter((m): m is Module => !!m),
      }));
    },
    enrichedCategories: (state, getters) => {
      const map = getters.moduleMap as Map<string, Module>;
      const enrichedSemesters = getters.enrichedSemesters;
      const startSemester = getters.startSemester;
      const accreditedModules = getters.accreditedModules;
      return state.categories.map(category => ({
        ...category,
        earnedEcts: getEarnedEcts(category, enrichedSemesters, startSemester, accreditedModules),
        plannedEcts: getPlannedEcts(category, enrichedSemesters, startSemester),
        colorClass: getColorClassForCategoryId(category.id),
        modules: category.moduleIds.map(id => map.get(id)).filter((m): m is Module => !!m),
      }));
    },
    enrichedFocuses: (state, getters) => {
      const plannedSet = getters.allPlannedModuleIdsSet as Set<string>;
      const map = getters.moduleMap as Map<string, Module>;
      const numberOfModulesRequiredToGetFocus = 8;
      return state.focuses.map(focus => {
        const allModulesForFocus = focus.moduleIds.map(id => map.get(id)).filter((m): m is Module => !!m);
        return {
          ...focus,
          numberOfMissingModules:
            Math.max(
              0,
              numberOfModulesRequiredToGetFocus - focus.moduleIds.filter(moduleId =>
                plannedSet.has(moduleId)).length
            ),
            // to only show actually available modules, we filter out predecessors of already planned ones
          availableModules: focus.moduleIds
            .filter(moduleId => {
              const successorId = map.get(moduleId)?.successorModuleId;
              return (
                !plannedSet.has(moduleId) &&
                !(successorId && plannedSet.has(successorId))
              );
            })
            .map(id => map.get(id))
            .filter((m): m is Module => !!m),
          modules: allModulesForFocus,
        };
      });
    },
  },
  mutations: {
    setModules(state, modules: Module[]) {
      state.modules = modules;
    },
    setCategories(state, categories: Category[]) {
      state.categories = categories;
    },
    setSemesters(state, semesters: Semester[]) {
      state.semesters = semesters;
    },
    setFocuses(state, focuses: Focus[]) {
      state.focuses = focuses;
    },
    setStartSemester(state, startSemester: SemesterInfo) {
      state.startSemester = startSemester;
    },
    setStudienordnung(state, studienordnung: Studienordnung) {
      state.studienordnung = studienordnung;
    },
    setValidationEnabled(state, validationEnabled: boolean) {
      state.validationEnabled = validationEnabled;
    },
    setAccreditedModules(state, accreditedModules: AccreditedModule[]) {
      state.accreditedModules = accreditedModules;
    },
    addSemester(state) {
      const newSemester = new Semester(state.semesters.length + 1, []).setName(state.startSemester);
      state.semesters.push(newSemester);
    },
    removeSemester(state, semesterNumber: number) {
      state.semesters.splice(state.semesters.findIndex(f => f.number === semesterNumber), 1);
    },
    removeModuleFromSemester(state, data: {semesterNumber: number, moduleId: string}) {
      const semester = state.semesters.find(s => s.number === data.semesterNumber);
      const index = semester.moduleIds.indexOf(data.moduleId);
      semester.moduleIds.splice(index, 1);
    },
    removeModuleFromAllSemesters(state, moduleId: string) {
      state.semesters.forEach(semester => {
        semester.moduleIds = semester.moduleIds.filter(id => id !== moduleId);
      });
    },
    addModuleToSemester(state, data: {semesterNumber: number, moduleId: string}) {
      state.semesters.find(s => s.number === data.semesterNumber).moduleIds.push(data.moduleId);
    },
    setModuleIdsForSemester(state, data: {semesterNumber: number, moduleIds: string[]}) {
      state.semesters.find(s => s.number === data.semesterNumber).moduleIds = data.moduleIds;
    },
    updateNameOfAllSemesters(state) {
      state.semesters.forEach(s => s.setName(state.startSemester));
    },
    updateNextPossibleSemesterOfAllModules(state) {
      state.modules.forEach(m => m.calculateNextPossibleSemester(state.startSemester))
    },
    updateValidationInfoOfAllModules(state, enrichedSemesters: Semester[]) {
      if(state.validationEnabled) {
        state.modules.forEach(module => module.validateModule(enrichedSemesters, state.accreditedModules));
        state.accreditedModules.forEach(module => module.validateModule(enrichedSemesters, state.accreditedModules));
      } else {
        state.modules.forEach(module => module.validationInfo = null);
        state.accreditedModules.forEach(module => module.validationInfo = null);
      }
    },
    addAccreditedModule(state, accreditedModule: AccreditedModule) {
      state.accreditedModules.push(accreditedModule);
    },
    removeAccreditedModule(state, accreditedModule: AccreditedModule) {
      state.accreditedModules.splice(state.accreditedModules.indexOf(accreditedModule), 1);
    }
  },
  actions: {
    async loadModules (context) {
      const response = await fetch(`${BASE_URL}${ROUTE_MODULES}`);
      const json = await response.json();
      const modules = json.map(m =>
        new Module(
          m.id,
          m.name,
          m.url,
          m.categoriesForColoring,
          Number(m.ects),
          m.term,
          m.recommendedModuleIds,
          m.dependentModuleIds,
          m.successorModuleId,
          m.predecessorModuleId,
          m.isDeactivated,
          m.isMandatory
        )
      );
      context.commit('setModules', modules);
    },
    async loadCategories (context) {
      const response = await fetch(`${BASE_URL}${store.getters.studienordnung}${ROUTE_CATEGORIES}`);
      const json = await response.json();
      const categories = json.map(c => new Category(c.id, c.name, Number(c.required_ects), c.modules.map(m => m.id)));
      context.commit('setCategories', categories);
    },
    async loadFocuses (context) {
      const response = await fetch(`${BASE_URL}${store.getters.studienordnung}${ROUTE_FOCUSES}`);
      const json = await response.json();
      const focuses = json.map(f => new Focus(f.id, f.name, f.modules.map(m => m.id)));
      context.commit('setFocuses', focuses);
    },
    async setStartSemester (context, startSemester: SemesterInfo) {
      context.commit('setStartSemester', startSemester);

      await store.dispatch('loadCategories');
      await store.dispatch('loadFocuses');

      context.commit('updateNameOfAllSemesters');
      context.commit('updateNextPossibleSemesterOfAllModules');
      store.dispatch('updateValidationInfoOfAllModules');
    },
    async setStudienordnung (context, studienordnung: Studienordnung) {
      context.commit('setStudienordnung', studienordnung);

      await store.dispatch('loadCategories');
      await store.dispatch('loadFocuses');

      store.dispatch('updateValidationInfoOfAllModules');
    },
    updateValidationInfoOfAllModules(context) {
      context.commit('updateValidationInfoOfAllModules', context.getters.enrichedSemesters);
    },
  }
});
function getEarnedEcts(
  category: Category | undefined,
  enrichedSemesters: Semester[],
  startSemester: SemesterInfo | undefined,
  accreditedModules: AccreditedModule[],
): number {
  if (startSemester === undefined) {
    return 0;
  }
  const indexOfLastCompletedSemester = SemesterInfo.now().difference(startSemester);

  if (indexOfLastCompletedSemester < 0) {
    return 0;
  }

  const ectsInSemesters = enrichedSemesters
    .slice(0, indexOfLastCompletedSemester)
    .flatMap((semester) => semester.modules)
    .filter((module) => !category || category.moduleIds.includes(module.id))
    .reduce((previousTotal, module) => previousTotal + module.ects, 0);
  const accreditedEcts = accreditedModules
    .filter(module => !category || module.categoryIds.includes(category.id))
    .reduce((previousTotal, module) => previousTotal + module.ects, 0);
  return ectsInSemesters + accreditedEcts;
}

function getPlannedEcts(
  category: Category | undefined,
  enrichedSemesters: Semester[],
  startSemester: SemesterInfo | undefined,
): number {
  if (startSemester === undefined) {
    return 0;
  }

  let semestersToConsider = enrichedSemesters;
  const indexOfLastCompletedSemester = SemesterInfo.now().difference(startSemester);

  if (indexOfLastCompletedSemester >= 0) {
    semestersToConsider = semestersToConsider.slice(indexOfLastCompletedSemester)
  }

  return semestersToConsider
    .flatMap((semester) => semester.modules)
    .filter((module) => !category || category.moduleIds.includes(module.id))
    .reduce((previousTotal, module) => previousTotal + module.ects, 0);
}
