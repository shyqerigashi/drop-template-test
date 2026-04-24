/**
 * Oxlint JS plugin (ESLint-compatible API): contract / models import boundaries + admin SPA `~/` rules.
 * Shared by **`apps/api`** and **`apps/admin`** Oxlint configs (repo root **`scripts/`**).
 *
 * @see https://oxc.rs/docs/guide/usage/linter/js-plugins.html
 */

/** @param {string} spec */
function isLocalSpecifier(spec) {
  return spec.startsWith("~/") || spec.startsWith(".");
}

/** @param {string} spec */
function isAllowedExternal(spec) {
  return spec === "zod" || spec.startsWith("zod/") || spec === "@orpc/contract" || spec.startsWith("@orpc/contract/");
}

/**
 * @param {string} spec
 * @param {"contract" | "models"} role
 */
function checkLocalSpecifier(spec, role) {
  if (spec.startsWith(".")) {
    return spec.endsWith(".contract") || spec.endsWith(".models");
  }
  if (spec.startsWith("~/")) {
    if (role === "models") {
      return spec.endsWith(".models");
    }
    return spec.endsWith(".contract") || spec.endsWith(".models");
  }
  return true;
}

/** @param {string} spec */
function isModelsModuleSpecifier(spec) {
  return spec.endsWith(".models") || /\/[^/]+\.models$/.test(spec);
}

/** @param {string} filename */
function normalizePath(filename) {
  return filename.replace(/\\/g, "/");
}

/**
 * @param {string} filename
 * @returns {"contract" | "models" | "admin-spa" | null}
 */
function fileRole(filename) {
  const n = normalizePath(filename);
  if (n.includes("/apps/admin/src/")) {
    if (n.includes(".test.") || n.includes(".spec.")) {
      return null;
    }
    return "admin-spa";
  }
  if (!n.includes("/apps/api/src/")) {
    return null;
  }
  const base = n.slice(n.lastIndexOf("/") + 1);
  if (base === "admin.contract.ts" || base.endsWith(".contract.ts")) {
    return "contract";
  }
  if (base.endsWith(".models.ts")) {
    return "models";
  }
  return null;
}

/** @type {import("eslint").Rule.RuleModule} */
const importBoundaries = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Enforce API contract/models import boundaries and admin SPA `~/` imports to `.contract` / `.models` only.",
    },
    schema: [],
    messages: {
      disallowedLocal:
        "Disallowed local import \"{{spec}}\" in {{role}} files (expected path ending in .contract or .models per role).",
      disallowedExternal:
        "External import \"{{spec}}\" not allowed in {{role}} files (only \"zod\" and \"@orpc/contract\").",
      spaTilde:
        "Admin SPA may only import API paths ending in .contract or .models; got \"{{spec}}\".",
      noReexportModels: "Contract files must not re-export from models (remove export from \"{{spec}}\").",
      noStarModels: "Contract files must not export * from models (\"{{spec}}\").",
    },
  },

  create(context) {
    const filename = context.filename ?? context.getFilename?.() ?? "";
    const role = fileRole(filename);
    if (!role) {
      return {};
    }

    function report(node, messageId, spec, data = {}) {
      if (!node) {
        return;
      }
      context.report({
        node,
        messageId,
        data: { spec, ...data },
      });
    }

    return {
      ImportDeclaration(node) {
        const spec = node.source?.value;
        if (typeof spec !== "string") {
          return;
        }
        if (role === "admin-spa") {
          if (spec.startsWith("~/") && !(spec.endsWith(".contract") || spec.endsWith(".models"))) {
            report(node.source, "spaTilde", spec);
          }
          return;
        }
        if (role === "contract" || role === "models") {
          if (isLocalSpecifier(spec)) {
            if (!checkLocalSpecifier(spec, role)) {
              report(node.source, "disallowedLocal", spec, { role });
            }
          } else if (!isAllowedExternal(spec)) {
            report(node.source, "disallowedExternal", spec, { role });
          }
        }
      },

      ExportNamedDeclaration(node) {
        if (role !== "contract" || !node.source) {
          return;
        }
        const spec = node.source.value;
        if (typeof spec !== "string") {
          return;
        }
        if (isModelsModuleSpecifier(spec)) {
          report(node.source, "noReexportModels", spec);
        }
      },

      ExportAllDeclaration(node) {
        if (role !== "contract") {
          return;
        }
        const spec = node.source?.value;
        if (typeof spec !== "string") {
          return;
        }
        if (isModelsModuleSpecifier(spec)) {
          report(node.source, "noStarModels", spec);
        }
      },
    };
  },
};

const plugin = {
  meta: { name: "drop-boundary-imports" },
  rules: {
    "import-boundaries": importBoundaries,
  },
};

export default plugin;
