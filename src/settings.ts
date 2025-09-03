import * as fs from "fs";
import * as path from "path";
import * as vscode from "vscode";
import { Filter, generateSvgUri, Group, Project, LogAnalysisConfig, LogAnalysisPattern, LogAnalysisFilter } from "./utils";

function getSettingFile(storageUri: vscode.Uri): string {
  const storagePath: string = storageUri.fsPath;

  // Create the directory if it does not exist
  if (!fs.existsSync(storagePath)) {
    fs.mkdirSync(storagePath, { recursive: true });
  }

  return path.join(storagePath, "vscode_log_analysis.json");
}

export function openSettings(storageUri: vscode.Uri) {
  const settingFile = getSettingFile(storageUri);

  vscode.workspace.openTextDocument(settingFile).then((doc) => {
    vscode.window.showTextDocument(doc);
  });
}

export function readSettings(storageUri: vscode.Uri): Project[] {
  const settingFile = getSettingFile(storageUri);
  const projects: Project[] = [];

  if (fs.existsSync(settingFile)) {
    try {
      const text = fs.readFileSync(settingFile, "utf8");
      const parsed = JSON.parse(text);

      parsed.projects.map((p: Project) => {
        const project: Project = {
          groups: [],
          name: p.name,
          id: `${Math.random()}`,
          selected: false,
        };
        p.groups.map((g: Group) => {
          const group: Group = {
            filters: [],
            name: g.name as string,
            isHighlighted: false,
            isShown: false,
            id: `${Math.random()}`,
          };
          g.filters.map((f: any) => {
            const filterId = `${Math.random()}`;
            const filter = {
              name: f.name || f.regex || "Filter", // Backward compatibility
              regex: new RegExp(f.regex),
              color: f.color as string,
              isHighlighted: false,
              isShown: false,
              id: filterId,
              iconPath: generateSvgUri(f.color, f.isHighlighted, f.isExclude),
              isExclude: f.isExclude,
              count: 0,
            };
            group.filters.push(filter);
          });
          project.groups.push(group);
        });
        projects.push(project);
      });
    } catch (e) {
      vscode.window.showErrorMessage("The settings file is broken");
    }
  }

  // Merge VSCode configuration with existing projects
  return mergeVSCodeConfiguration(projects);
}

/**
 * Checks if a file URI matches any of the configured logAnalysis.logFiles patterns
 */
export function isLogFile(fileUri: vscode.Uri): boolean {
  const config = readVSCodeConfiguration();
  
  // If no logFiles are configured, consider all files (backward compatibility)
  if (!config.logFiles || config.logFiles.length === 0) {
    return true;
  }

  const filePath = fileUri.fsPath;
  
  for (const pattern of config.logFiles) {
    // Replace VSCode variables
    let resolvedPattern = pattern.replace('${workspaceFolder}', vscode.workspace.workspaceFolders?.[0]?.uri.fsPath || '');
    
    // Normalize path separators for cross-platform compatibility
    resolvedPattern = resolvedPattern.replace(/\//g, path.sep);
    const normalizedFilePath = filePath.replace(/\//g, path.sep);
    
    // Simple glob matching - support * wildcard
    if (resolvedPattern.includes('*')) {
      const regexPattern = resolvedPattern
        .replace(/\./g, '\\.')  // Escape dots
        .replace(/\*/g, '.*');  // Convert * to .*
      
      if (new RegExp(regexPattern).test(normalizedFilePath)) {
        return true;
      }
    } else {
      // Exact path match
      if (normalizedFilePath === resolvedPattern) {
        return true;
      }
    }
  }
  
  return false;
}

export function saveSettings(storageUri: vscode.Uri, projects: Project[]) {
  const settingFile = getSettingFile(storageUri);

  const content = JSON.stringify(
    {
      projects: projects.map((project) => ({
        name: project.name,
        groups: project.groups.map((group) => ({
          name: group.name,
          filters: group.filters.map((filter) => ({
            name: filter.name,
            regex: filter.regex.source,
            color: filter.color,
            isExclude: filter.isExclude,
          })),
        })),
      })),
    },
    null,
    2
  );

  fs.writeFileSync(settingFile, content, "utf8");
}

/**
 * Reads logAnalysis configuration from VSCode workspace settings
 */
export function readVSCodeConfiguration(): LogAnalysisConfig {
  const config = vscode.workspace.getConfiguration('logAnalysis');
  
  return {
    logFiles: config.get<string[]>('logFiles'),
    patterns: config.get<LogAnalysisPattern[]>('patterns'),
    filters: config.get<LogAnalysisFilter[]>('filters'),
    analysis: config.get('analysis'),
    statistics: config.get('statistics'),
  };
}

/**
 * Converts VSCode logAnalysis configuration patterns to Filter format
 */
function convertPatternToFilter(pattern: LogAnalysisPattern, groupName: string = "VSCode Patterns"): Filter {
  const filterId = `${Math.random()}`;
  return {
    name: pattern.name,
    regex: new RegExp(pattern.regex),
    color: pattern.color,
    isHighlighted: false,
    isShown: false,
    id: filterId,
    iconPath: generateSvgUri(pattern.color, false, false),
    isExclude: false,
    count: 0,
  };
}

/**
 * Converts VSCode logAnalysis configuration filters to Filter format  
 */
function convertVSCodeFilterToFilter(vsFilter: LogAnalysisFilter, groupName: string = "VSCode Filters"): Filter {
  const filterId = `${Math.random()}`;
  const flags = vsFilter.caseSensitive ? 'g' : 'gi';
  return {
    name: vsFilter.name,
    regex: new RegExp(vsFilter.regex, flags),
    color: '#888888', // Default color for VSCode filters
    isHighlighted: false,
    isShown: vsFilter.enabled,
    id: filterId,
    iconPath: generateSvgUri('#888888', false, false),
    isExclude: false,
    count: 0,
  };
}

/**
 * Merges VSCode configuration with existing projects
 */
export function mergeVSCodeConfiguration(existingProjects: Project[]): Project[] {
  const vsCodeConfig = readVSCodeConfiguration();
  
  if (!vsCodeConfig.patterns && !vsCodeConfig.filters) {
    return existingProjects;
  }

  // Create or find VSCode configuration project
  let vsCodeProject = existingProjects.find(p => p.name === "VSCode Configuration");
  
  if (!vsCodeProject) {
    vsCodeProject = {
      groups: [],
      name: "VSCode Configuration",
      id: `vscode-config-${Math.random()}`,
      selected: false,
    };
    existingProjects.push(vsCodeProject);
  } else {
    // Clear existing groups to refresh from current VSCode config
    vsCodeProject.groups = [];
  }

  // Add patterns as a group
  if (vsCodeConfig.patterns && vsCodeConfig.patterns.length > 0) {
    const patternGroup: Group = {
      filters: [],
      name: "Patterns",
      isHighlighted: false,
      isShown: false,
      id: `patterns-${Math.random()}`,
    };

    vsCodeConfig.patterns.forEach(pattern => {
      patternGroup.filters.push(convertPatternToFilter(pattern));
    });

    vsCodeProject.groups.push(patternGroup);
  }

  // Add filters as a group
  if (vsCodeConfig.filters && vsCodeConfig.filters.length > 0) {
    const filterGroup: Group = {
      filters: [],
      name: "Filters", 
      isHighlighted: false,
      isShown: false,
      id: `filters-${Math.random()}`,
    };

    vsCodeConfig.filters.forEach(filter => {
      filterGroup.filters.push(convertVSCodeFilterToFilter(filter));
    });

    vsCodeProject.groups.push(filterGroup);
  }

  return existingProjects;
}
