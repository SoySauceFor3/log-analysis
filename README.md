# log-analysis README

Highlight your logs with colorful filters, and manipulate what to display for better log file reading.  
This extension is inspired by [textAnalysisTool.NET](https://textanalysistool.github.io/).

## Features

- Create filters based on user input regular expressions
- Highlight lines that match the filters
- Focus mode: hide lines that don't match your filters
- Import and export filters
- **VSCode Configuration Support**: Define patterns and filters directly in your `.vscode/settings.json` file for project-specific log analysis

## Usage

![default_usage](https://raw.githubusercontent.com/SoySauceFor3/log-analysis/main/image/default_usage.png)  
In this picture, there are two filters with default settings located in the "FILTERS" tab. The left editor holds the original document, and all the lines that matches any of the filters have been highlighted. The right editor holds the focus mode of the left document, and notice that the lines which don't match any of the filters' regex are gone.
The focus mode is implemented as a virtual document (read-only), and the original document is not modified.

### Customization for filters

This extension creates a tab "FILTERS" in the explorer sidebar. This tab holds all the filters created and allows for filter management.
![filter](https://raw.githubusercontent.com/SoySauceFor3/log-analysis/main/image/filter.png)  
Each line in the tab contains one filter. The filled/unfilled circle represents the color of the filter and whether the highlight is applied to documents. The text represents the **name** of the filter (hover to see the regex pattern). And the number in smaller font, if there is one, represents the number of lines that match the regex in the active editor.  
For each filter, there are these attributes:

- Name: a descriptive name for the filter (you can edit both name and regex by clicking the pencil icon)
- Color: the color is generated randomly, but if you don't like it, you can generate a new filter.
- Regex: the regular expression pattern (visible on hover over the filter name)
- isHighlighted: If true, the lines that matches the regex will be highlighted with the filter's color. If false, this filter will be ignored for color highlighting. You can toggle this attribute by clicking the paint bucket icon.
- isShown: Used in focus mode. If true, the lines that matches the regex will be kept; If false, the lines will be removed, unless other filters keep the line. You can toggle this attribute by clicking the eye icon.  
  If one line matches multiple regex, because the highlight will overwrite themselves, the final color is not deterministic. However, the line is still counted in all the filters.

### Focus Mode

You can use `log-analysis.turnOnFocusMode` command to activate focus mode for the active editor. The command has a default shortcut: `ctrl/cmd + h`, or the second icon located on the top of the tab can achieve the same goal. And as the focus mode is just another tab, you can close focus mode as how you close any vscode tab.

### Import and Export

The filters can be imported and exported as json files. Related commands are `log-analysis.exportFilters` and `log-analysis.importFilters` and the ... icon on the top of the tab can achieve the same goal.

## VSCode Configuration Support

You can now define log analysis patterns and filters directly in your VSCode workspace settings (`.vscode/settings.json`). This allows for project-specific configurations that are automatically loaded when the extension starts.

### Configuration Options

Add the following configuration to your `.vscode/settings.json` file:

```json
{
  "logAnalysis.logFiles": [
    "${workspaceFolder}/logs/app.log",
    "${workspaceFolder}/logs/*.log"
  ],
  "logAnalysis.patterns": [
    {
      "name": "Error Messages",
      "regex": "\\[error\\]|ERROR",
      "color": "#ff4444",
      "backgroundColor": "#331111",
      "severity": "error"
    },
    {
      "name": "Warning Messages", 
      "regex": "\\[warn\\]|WARNING",
      "color": "#ffaa44",
      "backgroundColor": "#332211",
      "severity": "warning"
    }
  ],
  "logAnalysis.filters": [
    {
      "name": "All Errors",
      "regex": "\\[error\\]|ERROR|Failed|failed",
      "caseSensitive": false,
      "enabled": true
    }
  ],
  "logAnalysis.analysis": {
    "autoAnalyze": true,
    "maxFileSize": "50MB",
    "refreshInterval": 2000,
    "highlightMatches": true,
    "showLineNumbers": true,
    "wordWrap": true
  },
  "logAnalysis.statistics": {
    "enabled": true,
    "trackPatterns": [
      "\\[error\\]",
      "\\[warn\\]"
    ]
  }
}
```

### Configuration Properties

- **`logAnalysis.logFiles`**: Array of log file paths to analyze (supports VSCode variables like `${workspaceFolder}`). **Only files matching these patterns will be processed by the extension.**
- **`logAnalysis.patterns`**: Array of highlighting patterns with colors and severity levels
- **`logAnalysis.filters`**: Array of filters for log analysis and debugging
- **`logAnalysis.analysis`**: Analysis behavior settings
- **`logAnalysis.statistics`**: Statistics collection settings

When VSCode configuration is present, it will be automatically merged with your existing filter projects and appear as a "VSCode Configuration" project in the extension.

**Important**: When `logAnalysis.logFiles` is configured, the extension will **only** apply highlighting and focus mode to files that match the specified patterns. This allows for targeted log analysis and improved performance by avoiding processing of non-log files.

## Handling Huge Files

In VS Code, when opening files larger than 50MB, the use of extensions is restricted to ensure performance and memory efficiency. This limitation helps maintain a responsive and stable environment when handling large files. More details on this can be found in [#31078](https://github.com/microsoft/vscode/issues/31078). By using the extension below, you can enable extension functionality when opening large files, allowing for log analysis.

It works well with [![Visual Studio Marketplace Version](https://img.shields.io/visual-studio-marketplace/v/mbehr1.vsc-lfs?color=green&label=vsc-lfs&logo=visual-studio-code)](https://marketplace.visualstudio.com/items?itemName=mbehr1.vsc-lfs) to handle large log files.
