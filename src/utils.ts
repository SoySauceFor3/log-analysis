import * as vscode from "vscode";

// One filter corresponds to one line in the configuration file
export type Filter = {
  name: string; // display name for the filter
  isHighlighted: boolean; // if the matching lines will be highlighted
  isShown: boolean; //if the matching lines will be kept in focus mode
  isExclude: boolean; // if the matching lines will be excluded
  regex: RegExp;
  color: string;
  id: string; //random generated number
  iconPath: vscode.Uri; //dataUri representing the isHighlighted/isNotHighlighted svg icon
  count: number; //count of lines which match the filter in the active editor
};

export type Group = {
  filters: Filter[];
  isHighlighted: boolean; // if the matching lines will be highlighted
  isShown: boolean; //if the matching lines will be kept in focus mode
  name: string;
  id: string; //random generated number
};

export type Project = {
  groups: Group[];
  name: string;
  id: string;
  selected: boolean;
};

// VSCode workspace configuration types for logAnalysis
export type LogAnalysisPattern = {
  name: string;
  regex: string;
  color: string;
  backgroundColor?: string;
  severity: 'error' | 'warning' | 'info' | 'debug';
};

export type LogAnalysisFilter = {
  name: string;
  regex: string;
  caseSensitive: boolean;
  enabled: boolean;
};

export type LogAnalysisConfig = {
  logFiles?: string[];
  patterns?: LogAnalysisPattern[];
  filters?: LogAnalysisFilter[];
  analysis?: {
    autoAnalyze?: boolean;
    maxFileSize?: string;
    refreshInterval?: number;
    highlightMatches?: boolean;
    showLineNumbers?: boolean;
    wordWrap?: boolean;
  };
  statistics?: {
    enabled?: boolean;
    trackPatterns?: string[];
  };
};

export function generateRandomColor(isExclude: boolean = false): string {
  return isExclude
    ? `hsl(${Math.floor(360 * Math.random())}, 40%, 80%)`
    : `hsl(${Math.floor(360 * Math.random())}, 50%, 40%)`;
}

// Creates an svg icon representing a filter: a filled circle if the filter is highlighted, or an empty circle otherwise.
// this icon is stored as a dataUri.
export function generateSvgUri(
  color: string,
  isHighlighted: boolean,
  isExclude: boolean
): vscode.Uri {
  let fullSvg, emptySvg;

  if (isExclude) {
    // Do not enter sign - filled circle with white bar
    fullSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <circle fill="${color}" cx="50" cy="50" r="50"/>
      <rect x="10" y="40" width="80" height="20" fill="white"/>
    </svg>`;
    // Do not enter sign - outline only
    emptySvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <circle stroke="${color}" fill="transparent" stroke-width="10" cx="50" cy="50" r="45"/>
      <rect x="15" y="41" width="70" height="18" fill="${color}"/>
    </svg>`;
  } else {
    fullSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle fill="${color}" cx="50" cy="50" r="50"/></svg>`;
    emptySvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle stroke="${color}" fill="transparent" stroke-width="10" cx="50" cy="50" r="45"/></svg>`;
  }

  const svgContent = isHighlighted ? fullSvg : emptySvg;
  const dataUri = `data:image/svg+xml;base64,${btoa(svgContent)}`;
  return vscode.Uri.parse(dataUri);
}

export function setStatusBarMessage(message: string) {
  vscode.window.setStatusBarMessage(`LOG ANALYSIS: ${message}`, 5000);
}

export function getProjectSelectedIndex(projects: Project[]): number {
  const selectedIndex = projects.findIndex((p) => p.selected);
  return selectedIndex;
}

export function setProjectSelectedFlag(projects: Project[], index: number) {
  projects.forEach((p) => (p.selected = false));

  if (index >= 0 && index < projects.length) {
    projects[index].selected = true;
  } else {
    console.log(`Invalid index: ${index}`);
  }
}
