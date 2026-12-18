import { create } from 'zustand'
import {
  initialAbout,
  initialExperience,
  initialEducation,
  initialSkills,
  initialSoftwares,
  initialAcademicProjects,
  initialPersonalProjects,
  initialExtracurricular,
  initialBlog,
} from '../data/initialData'
import { fetchPortfolio, saveFullPortfolio } from '../utils/api'

function applyContentToSetter(set, content) {
  if (!content || typeof content !== 'object') return;
  set({
    aboutData: content.aboutData || initialAbout,
    experienceData: content.experienceData || initialExperience,
    educationData: content.educationData || initialEducation,
    skillsData: content.skillsData || initialSkills,
    softwaresData: content.softwaresData || initialSoftwares,
    academicProjectsData: content.academicProjectsData || initialAcademicProjects,
    personalProjectsData: content.personalProjectsData || initialPersonalProjects,
    extracurricularData: content.extracurricularData || initialExtracurricular,
    blogData: content.blogData || initialBlog,
  });
}

export const useStore = create((set, get) => ({
  mode: 'professional', // 'professional' | 'creative'
  setMode: (mode) => set({ mode }),
  toggleMode: () => set((state) => ({ mode: state.mode === 'professional' ? 'creative' : 'professional' })),

  isAdmin: false,
  setAdmin: (val) => set({ isAdmin: val }),

  isSaving: false,
  isFetching: false,
  saveSuccess: false,
  saveError: null,
  portfolioVersion: null,

  aboutData: initialAbout,
  experienceData: initialExperience,
  educationData: initialEducation,
  skillsData: initialSkills,
  softwaresData: initialSoftwares,
  academicProjectsData: initialAcademicProjects,
  personalProjectsData: initialPersonalProjects,
  extracurricularData: initialExtracurricular,
  blogData: initialBlog,

  hydrateContent: (content, version = null) => {
    applyContentToSetter(set, content);
    if (version !== null) set({ portfolioVersion: version });
  },

  fetchSupabaseData: async () => {
    set({ isFetching: true });
    try {
      const doc = await fetchPortfolio();
      if (doc && doc.content && Object.keys(doc.content).length > 0) {
        applyContentToSetter(set, doc.content);
        set({ portfolioVersion: doc.version ?? null });
      }
    } catch (err) {
      console.error('Error fetching portfolio data from VPS API:', err);
    } finally {
      set({ isFetching: false });
    }
  },

  saveSupabaseData: async () => {
    const state = get();
    set({ isSaving: true, saveSuccess: false, saveError: null });
    const content = {
      aboutData: state.aboutData,
      experienceData: state.experienceData,
      educationData: state.educationData,
      skillsData: state.skillsData,
      softwaresData: state.softwaresData,
      academicProjectsData: state.academicProjectsData,
      personalProjectsData: state.personalProjectsData,
      extracurricularData: state.extracurricularData,
      blogData: state.blogData,
    };
    try {
      const res = await saveFullPortfolio(content);
      set({ saveSuccess: true, portfolioVersion: res?.version ?? state.portfolioVersion });
      setTimeout(() => set({ saveSuccess: false }), 3000);
    } catch (err) {
      console.error('Error saving portfolio:', err);
      set({ saveError: err.message || 'Failed to save changes.' });
      setTimeout(() => set({ saveError: null }), 5000);
    } finally {
      set({ isSaving: false });
    }
  },

  updateField: (field, newData) => {
    set({ [field]: newData });
  },
}))
