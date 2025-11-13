import * as fs from "fs";
import * as path from "path";

const errors = [];
const warnings = [];

// Forbidden patterns for static export
const forbiddenPatterns = [
  {
    pattern: /getServerSideProps/g,
    message: "getServerSideProps is not compatible with static export",
    severity: "error",
  },
  {
    pattern: /export\s+const\s+revalidate\s*=/g,
    message: "ISR (revalidate) is not compatible with static export",
    severity: "error",
  },
  {
    pattern: /export\s+const\s+dynamic\s*=\s*['"]force-dynamic['"]/g,
    message: "dynamic='force-dynamic' is not compatible with static export",
    severity: "error",
  },
  {
    pattern: /from\s+['"]next\/headers['"]/g,
    message: "next/headers is not compatible with static export",
    severity: "error",
  },
  {
    pattern: /\bcookies\(\)/g,
    message: "cookies() from next/headers is not compatible with static export",
    severity: "error",
  },
  {
    pattern: /\bheaders\(\)/g,
    message: "headers() from next/headers is not compatible with static export",
    severity: "error",
  },
  {
    pattern: /['"]server-only['"]/g,
    message: "server-only imports are not compatible with static export",
    severity: "error",
  },
  {
    pattern: /export\s+async\s+function\s+(GET|POST|PUT|DELETE|PATCH)/g,
    message: "Route handlers (API routes) are not compatible with static export",
    severity: "error",
  },
];

function checkFile(filePath) {
  const content = fs.readFileSync(filePath, "utf-8");
  const relativePath = path.relative(process.cwd(), filePath);

  forbiddenPatterns.forEach(({ pattern, message, severity }) => {
    const matches = content.match(pattern);
    if (matches) {
      const item = {
        file: relativePath,
        message: message,
        matches: matches.length,
      };

      if (severity === "error") {
        errors.push(item);
      } else {
        warnings.push(item);
      }
    }
  });

  // Check for dynamic segments without generateStaticParams
  const fileName = path.basename(filePath);
  const dirName = path.dirname(filePath);

  if (fileName === "page.tsx" || fileName === "page.ts" || fileName === "page.jsx" || fileName === "page.js") {
    // Check if directory name contains dynamic segment
    const dirSegments = dirName.split(path.sep);
    const hasDynamicSegment = dirSegments.some((seg) => seg.startsWith("[") && seg.endsWith("]"));

    if (hasDynamicSegment) {
      // Check if generateStaticParams exists
      if (!content.includes("generateStaticParams")) {
        errors.push({
          file: relativePath,
          message: "Dynamic route segment requires generateStaticParams for static export",
          matches: 1,
        });
      }
    }
  }
}

function scanDirectory(dir, skipDirs = ["node_modules", ".next", "out", ".git"]) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      if (!skipDirs.includes(entry.name)) {
        scanDirectory(fullPath, skipDirs);
      }
    } else if (entry.isFile()) {
      // Only check TypeScript/JavaScript files
      if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
        checkFile(fullPath);
      }
    }
  }
}

// Check next.config.ts/js
function checkNextConfig() {
  const configPaths = [
    path.join(process.cwd(), "next.config.ts"),
    path.join(process.cwd(), "next.config.js"),
    path.join(process.cwd(), "next.config.mjs"),
  ];

  let configPath = null;
  for (const p of configPaths) {
    if (fs.existsSync(p)) {
      configPath = p;
      break;
    }
  }

  if (!configPath) {
    errors.push({
      file: "next.config.*",
      message: "next.config file not found",
      matches: 1,
    });
    return;
  }

  const content = fs.readFileSync(configPath, "utf-8");

  if (!content.includes("output") || !content.includes("'export'") && !content.includes('"export"')) {
    errors.push({
      file: path.basename(configPath),
      message: "next.config must include output: 'export' for static export",
      matches: 1,
    });
  }

  if (!content.includes("unoptimized") || !content.includes("true")) {
    warnings.push({
      file: path.basename(configPath),
      message: "Consider setting images.unoptimized: true for static export",
      matches: 1,
    });
  }

  if (!content.includes("trailingSlash")) {
    warnings.push({
      file: path.basename(configPath),
      message: "Consider setting trailingSlash: true for static export",
      matches: 1,
    });
  }
}

// Check if app/api directory exists
function checkApiDirectory() {
  const apiDirs = [
    path.join(process.cwd(), "app", "api"),
    path.join(process.cwd(), "pages", "api"),
  ];

  for (const apiDir of apiDirs) {
    if (fs.existsSync(apiDir)) {
      errors.push({
        file: path.relative(process.cwd(), apiDir),
        message: "API routes directory should not exist for static export",
        matches: 1,
      });
    }
  }
}

console.log("🔍 Checking for static export compatibility...\n");

checkNextConfig();
checkApiDirectory();
scanDirectory(path.join(process.cwd(), "app"));

if (errors.length === 0 && warnings.length === 0) {
  console.log("✅ No issues found! Your app is ready for static export.\n");
  process.exit(0);
}

if (errors.length > 0) {
  console.error("❌ ERRORS found:\n");
  errors.forEach((err) => {
    console.error(`  📄 ${err.file}`);
    console.error(`     ${err.message}`);
    if (err.matches > 1) {
      console.error(`     (${err.matches} occurrences)`);
    }
    console.error("");
  });
}

if (warnings.length > 0) {
  console.warn("⚠️  WARNINGS:\n");
  warnings.forEach((warn) => {
    console.warn(`  📄 ${warn.file}`);
    console.warn(`     ${warn.message}`);
    if (warn.matches > 1) {
      console.warn(`     (${warn.matches} occurrences)`);
    }
    console.warn("");
  });
}

if (errors.length > 0) {
  console.error(`\n❌ Found ${errors.length} error(s) and ${warnings.length} warning(s).`);
  console.error("Please fix the errors before building for static export.\n");
  process.exit(1);
} else {
  console.log(`\n✅ No errors found, but ${warnings.length} warning(s) to review.\n`);
  process.exit(0);
}


