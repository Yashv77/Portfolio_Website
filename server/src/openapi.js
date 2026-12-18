import { ALL_SECTIONS } from './validator.js';

export function buildOpenApiSpec(publicServerUrl = 'https://api.yashv.space') {
  return {
    openapi: '3.1.0',
    info: {
      title: 'Yash Vardhan Portfolio Headless CMS & LLM Auto-Updater API',
      version: '1.0.0',
      description:
        'Atomic JSON API for reading and updating Yash Vardhan\'s dual-personality (professional + creative) portfolio website at https://yashv.space. Read GET /api/llm-guide first for voice, schema, and invariant rules.',
    },
    servers: [{ url: publicServerUrl }],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          description: 'PORTFOLIO_LLM_API_KEY or Admin Session Token',
        },
      },
      schemas: {
        DualText: {
          type: 'object',
          required: ['professional', 'creative'],
          properties: {
            professional: { type: 'string', description: 'Clean, technical, metric-driven recruiter/resume copy.' },
            creative: { type: 'string', description: 'Witty, slightly sarcastic builder-humor copy.' },
          },
        },
        BatchRequest: {
          type: 'object',
          required: ['operations'],
          properties: {
            summary: { type: 'string', description: 'Short human-readable changelog summary for version history.' },
            operations: {
              type: 'array',
              items: {
                type: 'object',
                required: ['op', 'section'],
                properties: {
                  op: {
                    type: 'string',
                    enum: ['add_item', 'patch_item', 'delete_item', 'replace_section', 'append_unique', 'remove_values'],
                  },
                  section: { type: 'string', enum: ALL_SECTIONS },
                  position: { type: 'string', enum: ['start', 'end'], default: 'start' },
                  upsert: { type: 'boolean', default: true },
                  id: { type: 'string', description: 'Target item string ID for patch_item / delete_item.' },
                  item: { type: 'object', description: 'Full item payload for add_item.' },
                  patch: { type: 'object', description: 'Partial fields to deep-merge for patch_item.' },
                  data: { description: 'Full replacement section value for replace_section.' },
                  values: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'Strings to append/remove for softwaresData.',
                  },
                },
              },
            },
          },
        },
      },
    },
    paths: {
      '/api/llm-guide': {
        get: {
          operationId: 'getLlmGuide',
          summary: 'Read the full LLM operating manual, dual-mode voice guide, and section schemas.',
          responses: { '200': { description: 'Markdown guide document.' } },
        },
      },
      '/api/portfolio': {
        get: {
          operationId: 'getFullPortfolio',
          summary: 'Fetch all 9 portfolio sections and current version metadata.',
          responses: { '200': { description: 'Full portfolio JSON.' } },
        },
      },
      '/api/portfolio/{section}': {
        get: {
          operationId: 'getPortfolioSection',
          summary: 'Fetch a single portfolio section by name.',
          parameters: [
            { name: 'section', in: 'path', required: true, schema: { type: 'string', enum: ALL_SECTIONS } },
          ],
          responses: { '200': { description: 'Section data.' } },
        },
        put: {
          operationId: 'replacePortfolioSection',
          summary: 'Replace an entire section (e.g. aboutData, skillsData, softwaresData) after taking a snapshot.',
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: 'section', in: 'path', required: true, schema: { type: 'string', enum: ALL_SECTIONS } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: {
                    summary: { type: 'string' },
                    data: {},
                  },
                },
              },
            },
          },
          responses: { '200': { description: 'Section updated.' } },
        },
      },
      '/api/portfolio/{section}/items': {
        post: {
          operationId: 'addPortfolioItem',
          summary: 'Add or upsert a single item into an item-list section (projects, experience, education, extracurricular, blog).',
          security: [{ BearerAuth: [] }],
          parameters: [
            {
              name: 'section',
              in: 'path',
              required: true,
              schema: {
                type: 'string',
                enum: ['educationData', 'experienceData', 'academicProjectsData', 'personalProjectsData', 'extracurricularData', 'blogData'],
              },
            },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['item'],
                  properties: {
                    summary: { type: 'string' },
                    position: { type: 'string', enum: ['start', 'end'], default: 'start' },
                    upsert: { type: 'boolean', default: true },
                    item: { type: 'object' },
                  },
                },
              },
            },
          },
          responses: { '200': { description: 'Item added.' } },
        },
      },
      '/api/portfolio/{section}/items/{id}': {
        patch: {
          operationId: 'patchPortfolioItem',
          summary: 'Deep-merge partial fields into an existing item by string ID.',
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: 'section', in: 'path', required: true, schema: { type: 'string' } },
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { type: 'object', description: 'Fields to merge (or { patch, summary }).' },
              },
            },
          },
          responses: { '200': { description: 'Item patched.' } },
        },
        delete: {
          operationId: 'deletePortfolioItem',
          summary: 'Delete an item by string ID after taking a snapshot.',
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: 'section', in: 'path', required: true, schema: { type: 'string' } },
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          ],
          responses: { '200': { description: 'Item deleted.' } },
        },
      },
      '/api/portfolio/batch': {
        post: {
          operationId: 'applyPortfolioBatch',
          summary: 'Execute multiple atomic portfolio operations in a single validated transaction.',
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/BatchRequest' },
              },
            },
          },
          responses: { '200': { description: 'Batch applied.' } },
        },
      },
      '/api/portfolio/versions': {
        get: {
          operationId: 'listPortfolioVersions',
          summary: 'List recent automatic pre-write version snapshots.',
          security: [{ BearerAuth: [] }],
          responses: { '200': { description: 'Snapshot list.' } },
        },
      },
      '/api/portfolio/rollback': {
        post: {
          operationId: 'rollbackPortfolio',
          summary: 'Roll back to the previous version or a specific snapshot version.',
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: false,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    version: { type: 'integer', description: 'Optional snapshot version number; omit to undo last edit.' },
                  },
                },
              },
            },
          },
          responses: { '200': { description: 'Rolled back.' } },
        },
      },
      '/api/assets/upload': {
        post: {
          operationId: 'uploadAsset',
          summary: 'Upload an image or document via multipart/form-data or remote HTTPS sourceUrl.',
          security: [{ BearerAuth: [] }],
          responses: { '200': { description: 'Returns public asset URL.' } },
        },
      },
    },
  };
}
