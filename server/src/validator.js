export const ALL_SECTIONS = [
  'aboutData',
  'educationData',
  'experienceData',
  'academicProjectsData',
  'personalProjectsData',
  'extracurricularData',
  'skillsData',
  'softwaresData',
  'blogData',
];

export const ITEM_LIST_SECTIONS = new Set([
  'educationData',
  'experienceData',
  'academicProjectsData',
  'personalProjectsData',
  'extracurricularData',
  'blogData',
]);

export const VALID_PROJECT_CATEGORIES = new Map([
  ['mechanical', 'Mechanical'],
  ['web dev', 'Web Dev'],
  ['data analysis', 'Data Analysis'],
  ['data science', 'Data Science'],
]);

export const VALID_BLOCK_TYPES = new Set([
  'heading',
  'text',
  'image',
  'link',
  'document',
  'embed',
]);

function isPlainObject(v) {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function validateDualText(val, path, errors, requireNonEmpty = false) {
  if (!isPlainObject(val)) {
    errors.push(`${path} must be an object { professional: string, creative: string } (got ${Array.isArray(val) ? 'array' : typeof val}).`);
    return val;
  }
  if (typeof val.professional !== 'string') {
    errors.push(`${path}.professional must be a string.`);
  } else if (requireNonEmpty && val.professional.trim().length === 0) {
    errors.push(`${path}.professional cannot be empty.`);
  }
  if (typeof val.creative !== 'string') {
    errors.push(`${path}.creative must be a string.`);
  } else if (requireNonEmpty && val.creative.trim().length === 0) {
    errors.push(`${path}.creative cannot be empty.`);
  }
  return {
    ...val,
    professional: typeof val.professional === 'string' ? val.professional : '',
    creative: typeof val.creative === 'string' ? val.creative : '',
  };
}

function validateStringArray(val, path, errors) {
  if (!Array.isArray(val)) {
    errors.push(`${path} must be an array of strings.`);
    return [];
  }
  val.forEach((entry, idx) => {
    if (typeof entry !== 'string') {
      errors.push(`${path}[${idx}] must be a string.`);
    }
  });
  return val.map((v) => String(v));
}

function validateDetailBlocks(blocks, path, errors) {
  if (blocks === undefined) return [];
  if (!Array.isArray(blocks)) {
    errors.push(`${path} must be an array of detail block objects.`);
    return [];
  }
  return blocks.map((blk, i) => {
    const bPath = `${path}[${i}]`;
    if (!isPlainObject(blk)) {
      errors.push(`${bPath} must be an object.`);
      return blk;
    }
    if (!VALID_BLOCK_TYPES.has(blk.type)) {
      errors.push(`${bPath}.type must be one of: ${Array.from(VALID_BLOCK_TYPES).join(', ')}.`);
    }
    const id = blk.id !== undefined && blk.id !== null && String(blk.id).trim() !== ''
      ? String(blk.id)
      : `blk-${Date.now()}-${i}`;
    const normalized = { ...blk, id };
    if ((blk.type === 'heading' || blk.type === 'text') && typeof blk.content !== 'string') {
      errors.push(`${bPath}.content must be a string for '${blk.type}' blocks.`);
    }
    if (['image', 'link', 'document', 'embed'].includes(blk.type) && blk.url !== undefined && typeof blk.url !== 'string') {
      errors.push(`${bPath}.url must be a string.`);
    }
    return normalized;
  });
}

function normalizeId(rawId, path, errors, fallbackPrefix = 'item') {
  if (rawId === undefined || rawId === null || String(rawId).trim() === '') {
    return `${fallbackPrefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  }
  if (typeof rawId !== 'string' && typeof rawId !== 'number') {
    errors.push(`${path}.id must be a non-empty string.`);
    return String(rawId);
  }
  return String(rawId).trim();
}

export function validateItemForSection(section, rawItem, options = {}) {
  const { strict = false, allowCustomCategory = false } = options;
  const errors = [];
  if (!isPlainObject(rawItem)) {
    return { valid: false, errors: [`Item in ${section} must be a JSON object.`], item: rawItem };
  }

  const item = { ...rawItem };
  const path = `${section}.item`;

  if (section === 'educationData') {
    item.id = normalizeId(item.id, path, errors, 'edu');
    if (typeof item.degree !== 'string') errors.push(`${path}.degree must be a string.`);
    if (typeof item.institution !== 'string') errors.push(`${path}.institution must be a string.`);
    if (typeof item.year !== 'string') errors.push(`${path}.year must be a string.`);
    if (typeof item.score !== 'string') errors.push(`${path}.score must be a string.`);
    item.description = validateDualText(item.description, `${path}.description`, errors, false);
    item.detailBlocks = validateDetailBlocks(item.detailBlocks, `${path}.detailBlocks`, errors);
  } else if (section === 'experienceData') {
    item.id = normalizeId(item.id, path, errors, 'exp');
    if (typeof item.period !== 'string') errors.push(`${path}.period must be a string.`);
    if (typeof item.company !== 'string') errors.push(`${path}.company must be a string.`);
    item.title = validateDualText(item.title, `${path}.title`, errors, strict);
    item.description = validateDualText(item.description, `${path}.description`, errors, false);
    item.tags = validateStringArray(item.tags ?? [], `${path}.tags`, errors);
    item.detailBlocks = validateDetailBlocks(item.detailBlocks, `${path}.detailBlocks`, errors);
  } else if (section === 'academicProjectsData' || section === 'personalProjectsData') {
    item.id = normalizeId(item.id, path, errors, 'proj');
    item.title = validateDualText(item.title, `${path}.title`, errors, strict);
    item.description = validateDualText(item.description, `${path}.description`, errors, false);
    if (typeof item.category !== 'string' || item.category.trim() === '') {
      errors.push(`${path}.category must be one of: Mechanical, Web Dev, Data Analysis, Data Science.`);
    } else {
      const canonical = VALID_PROJECT_CATEGORIES.get(item.category.trim().toLowerCase());
      if (canonical) {
        item.category = canonical;
      } else if (strict && !allowCustomCategory) {
        errors.push(
          `${path}.category '${item.category}' is not a standard resume bucket (Mechanical, Web Dev, Data Analysis, Data Science). Pass allowCustomCategory: true to override.`
        );
      }
    }
    item.tags = validateStringArray(item.tags ?? [], `${path}.tags`, errors);
    item.imageUrl = typeof item.imageUrl === 'string' ? item.imageUrl : '';
    item.link = typeof item.link === 'string' ? item.link : '';
    item.github = typeof item.github === 'string' ? item.github : '';
    item.detailBlocks = validateDetailBlocks(item.detailBlocks, `${path}.detailBlocks`, errors);
  } else if (section === 'extracurricularData') {
    item.id = normalizeId(item.id, path, errors, 'ec');
    if (typeof item.organization !== 'string') errors.push(`${path}.organization must be a string.`);
    if (typeof item.period !== 'string') errors.push(`${path}.period must be a string.`);
    item.title = validateDualText(item.title, `${path}.title`, errors, strict);
    item.description = validateDualText(item.description, `${path}.description`, errors, false);
    item.tags = validateStringArray(item.tags ?? [], `${path}.tags`, errors);
    item.detailBlocks = validateDetailBlocks(item.detailBlocks, `${path}.detailBlocks`, errors);
  } else if (section === 'blogData') {
    item.id = normalizeId(item.id, path, errors, 'blog');
    if (typeof item.date !== 'string') errors.push(`${path}.date must be a YYYY-MM-DD string.`);
    item.title = validateDualText(item.title, `${path}.title`, errors, strict);
    item.excerpt = validateDualText(item.excerpt, `${path}.excerpt`, errors, false);
    item.tags = validateStringArray(item.tags ?? [], `${path}.tags`, errors);
    item.coverImage = typeof item.coverImage === 'string' ? item.coverImage : '';
    item.detailBlocks = validateDetailBlocks(item.detailBlocks, `${path}.detailBlocks`, errors);
  } else {
    errors.push(`Section '${section}' does not support individual item CRUD.`);
  }

  return { valid: errors.length === 0, errors, item };
}

export function validateSectionData(section, rawData, options = {}) {
  const errors = [];
  if (!ALL_SECTIONS.includes(section)) {
    return { valid: false, errors: [`Unknown section '${section}'. Valid sections: ${ALL_SECTIONS.join(', ')}`], data: rawData };
  }

  if (section === 'aboutData') {
    const data = validateDualText(rawData, 'aboutData', errors, options.strict);
    return { valid: errors.length === 0, errors, data };
  }

  if (section === 'softwaresData') {
    const data = validateStringArray(rawData, 'softwaresData', errors);
    return { valid: errors.length === 0, errors, data };
  }

  if (section === 'skillsData') {
    if (!Array.isArray(rawData)) {
      return { valid: false, errors: ['skillsData must be an array of { category, items: { professional, creative } }.'], data: rawData };
    }
    const data = rawData.map((grp, idx) => {
      if (!isPlainObject(grp)) {
        errors.push(`skillsData[${idx}] must be an object.`);
        return grp;
      }
      if (typeof grp.category !== 'string' || grp.category.trim() === '') {
        errors.push(`skillsData[${idx}].category must be a non-empty string.`);
      }
      if (!isPlainObject(grp.items)) {
        errors.push(`skillsData[${idx}].items must be { professional: string[], creative: string[] }.`);
        return grp;
      }
      const pro = validateStringArray(grp.items.professional, `skillsData[${idx}].items.professional`, errors);
      const cre = validateStringArray(grp.items.creative, `skillsData[${idx}].items.creative`, errors);
      return { ...grp, items: { professional: pro, creative: cre } };
    });
    return { valid: errors.length === 0, errors, data };
  }

  if (!Array.isArray(rawData)) {
    return { valid: false, errors: [`${section} must be an array.`], data: rawData };
  }

  const seenIds = new Set();
  const normalizedList = rawData.map((entry, idx) => {
    const res = validateItemForSection(section, entry, options);
    if (!res.valid) {
      res.errors.forEach((e) => errors.push(`${section}[${idx}]: ${e}`));
    }
    let item = res.item;
    if (item && typeof item.id === 'string') {
      if (seenIds.has(item.id)) {
        item = { ...item, id: `${item.id}-${idx}` };
      }
      seenIds.add(item.id);
    }
    return item;
  });

  return { valid: errors.length === 0, errors, data: normalizedList };
}

export function validateFullPortfolio(content, options = {}) {
  if (!isPlainObject(content)) {
    return { valid: false, errors: ['Portfolio content must be a JSON object with the 9 root sections.'], content };
  }
  const errors = [];
  const normalized = {};
  for (const section of ALL_SECTIONS) {
    if (!(section in content)) {
      errors.push(`Missing required top-level section '${section}'.`);
      continue;
    }
    const res = validateSectionData(section, content[section], options);
    if (!res.valid) errors.push(...res.errors);
    normalized[section] = res.data;
  }
  return { valid: errors.length === 0, errors, content: normalized };
}

export function deepMergeItem(existing, patch) {
  const result = { ...existing };
  for (const [key, val] of Object.entries(patch)) {
    if (key === 'id') continue; // Preserve target item ID on PATCH
    if (isPlainObject(val) && isPlainObject(existing[key])) {
      result[key] = { ...existing[key], ...val };
    } else {
      result[key] = val;
    }
  }
  return result;
}
