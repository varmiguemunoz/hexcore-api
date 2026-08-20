import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../../../../');
const modulesRoot = path.resolve(repoRoot, 'src/modules');

// ── Patterns ──────────────────────────────────────────────────────────────────

/** Detects relative imports into a local infrastructure/ folder */
const LOCAL_INFRA_IMPORT_RE = /from\s+['"](\.\.\/)+infrastructure\/|from\s+['"](\.\.\/)+(?:[^'"]+\/)?infrastructure\//;

/** Detects direct imports from shared/infrastructure/ (absolute-style paths) */
const SHARED_INFRA_IMPORT_RE = /from\s+['"][^'"]*shared\/infrastructure\//;

/** Detects direct Sequelize model access via property (e.g. this.UserModel.findOne) */
const MODEL_ACCESS_RE = /\.\w+Model\./;

// ── File classification ───────────────────────────────────────────────────────

function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(fullPath);
    return [fullPath];
  });
}

function toRepoPath(filePath) {
  return path.relative(repoRoot, filePath).replaceAll(path.sep, '/');
}

function isApplicationFile(repoPath) {
  return repoPath.includes('/application/');
}

function isGuardedAppFile(repoPath) {
  return (
    repoPath.includes('/application/commands/') ||
    repoPath.includes('/application/command/') ||
    repoPath.includes('/application/services/')
  );
}

function isTestFile(repoPath) {
  return repoPath.includes('/__tests__/') || repoPath.endsWith('.spec.js') || repoPath.endsWith('.spec.ts');
}

function isFacadeFile(repoPath) {
  return repoPath.endsWith('.facade.js') || repoPath.endsWith('.facade.ts');
}

// ── Data collection ───────────────────────────────────────────────────────────

const applicationFiles = walk(modulesRoot)
  .map(toRepoPath)
  .filter((repoPath) => isApplicationFile(repoPath) && !isTestFile(repoPath));

const interfaceFiles = walk(modulesRoot)
  .map(toRepoPath)
  .filter((p) => p.includes('/interface/') && !isTestFile(p));

const middlewareRoot = path.resolve(repoRoot, 'src/shared/middlewares');
const middlewareFiles = walk(middlewareRoot)
  .map(toRepoPath)
  .filter((p) => !isTestFile(p));

const moduleFiles = walk(modulesRoot)
  .map(toRepoPath)
  .filter((p) => p.endsWith('.js') && !isTestFile(p));

// ── Tests ────────────────────────────────────────────────────────────────────

describe('Hexagonal architecture boundaries', () => {
  it('allows infrastructure imports inside application only through explicit facade files', () => {
    const violations = applicationFiles.filter((repoPath) => {
      const content = fs.readFileSync(path.resolve(repoRoot, repoPath), 'utf8');
      return LOCAL_INFRA_IMPORT_RE.test(content) && !isFacadeFile(repoPath);
    });

    expect(violations).toEqual([]);
  });

  it('forbids direct local infrastructure imports from commands and services', () => {
    const violations = applicationFiles.filter((repoPath) => {
      if (!isGuardedAppFile(repoPath)) return false;
      const content = fs.readFileSync(path.resolve(repoRoot, repoPath), 'utf8');
      return LOCAL_INFRA_IMPORT_RE.test(content);
    });

    expect(violations).toEqual([]);
  });

  it('forbids direct shared/infrastructure imports from commands and services', () => {
    const violations = applicationFiles.filter((repoPath) => {
      if (!isGuardedAppFile(repoPath)) return false;
      const content = fs.readFileSync(path.resolve(repoRoot, repoPath), 'utf8');
      return SHARED_INFRA_IMPORT_RE.test(content);
    });

    expect(violations).toEqual([]);
  });

  it('forbids direct sequelize model access from commands and services', () => {
    const violations = applicationFiles.filter((repoPath) => {
      if (!isGuardedAppFile(repoPath)) return false;
      const content = fs.readFileSync(path.resolve(repoRoot, repoPath), 'utf8');
      return MODEL_ACCESS_RE.test(content);
    });

    expect(violations).toEqual([]);
  });
});

describe('Interface layer boundaries', () => {
  it('forbids interface files from importing local infrastructure', () => {
    const violations = interfaceFiles.filter((p) => {
      const content = fs.readFileSync(path.resolve(repoRoot, p), 'utf8');
      return LOCAL_INFRA_IMPORT_RE.test(content);
    });

    expect(violations).toEqual([]);
  });

  it('forbids interface files from direct sequelize model access', () => {
    const violations = interfaceFiles.filter((p) => {
      const content = fs.readFileSync(path.resolve(repoRoot, p), 'utf8');
      return MODEL_ACCESS_RE.test(content);
    });

    expect(violations).toEqual([]);
  });
});

describe('Shared middleware boundaries', () => {
  // shared/middlewares MUST NOT import from any modules/**/infrastructure/**
  const MODULE_INFRA_IMPORT_RE = /from\s+['""][^'"]*modules\/[^'"]+\/infrastructure\//;

  it('forbids shared middlewares from importing module infrastructure', () => {
    const violations = middlewareFiles.filter((p) => {
      const content = fs.readFileSync(path.resolve(repoRoot, p), 'utf8');
      return MODULE_INFRA_IMPORT_RE.test(content);
    });

    expect(violations).toEqual([]);
  });

  it('forbids shared middlewares from direct sequelize model access', () => {
    const violations = middlewareFiles.filter((p) => {
      const content = fs.readFileSync(path.resolve(repoRoot, p), 'utf8');
      return MODEL_ACCESS_RE.test(content);
    });

    expect(violations).toEqual([]);
  });
});

describe('Prisma-only module wiring boundaries', () => {
  it('forbids Sequelize imports in modules', () => {
    const violations = moduleFiles.filter((p) => {
      const content = fs.readFileSync(path.resolve(repoRoot, p), 'utf8');
      return /from\s+['"]sequelize['"]/.test(content);
    });

    expect(violations).toEqual([]);
  });

  it('forbids module factory signatures using models/sequelize deps', () => {
    const moduleFactoryFiles = moduleFiles.filter((p) => p.endsWith('.module.js'));
    const violations = moduleFactoryFiles.filter((p) => {
      const content = fs.readFileSync(path.resolve(repoRoot, p), 'utf8');
      return /create\w+Module\s*\(\s*\{[^}]*\bmodels\b|\bsequelize\b/.test(content);
    });

    expect(violations).toEqual([]);
  });
});
