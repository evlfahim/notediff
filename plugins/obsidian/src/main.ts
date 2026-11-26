import { Plugin, Notice, TFile } from "obsidian";
import { diffMarkdown, diffMarkdownReport, exportMarkdown } from "@notediff/core";

export default class NoteDiffPlugin extends Plugin {
  async onload() {
    this.addCommand({
      id: "diff-current-note",
      name: "NoteDiff: Diff current note against previous version",
      callback: () => this.diffCurrentNote(),
    });
  }

  async diffCurrentNote() {
    const file = this.app.workspace.getActiveFile();
    if (!(file instanceof TFile)) {
      new Notice("NoteDiff: no active note");
      return;
    }
    const current = await this.app.vault.read(file);
    // Obsidian does not expose version history via the public API; the skeleton
    // reads a sibling ".notediff-baseline.md" file as the previous version.
    // Step 11 will wire a real previous-version source.
    const baselinePath = file.path.replace(/\.md$/, ".notediff-baseline.md");
    const baselineFile = this.app.vault.getAbstractFileByPath(baselinePath);
    let previous = "";
    if (baselineFile instanceof TFile) {
      previous = await this.app.vault.read(baselineFile);
    } else {
      new Notice("NoteDiff: no baseline found; diffing against empty document");
    }
    const { summary } = diffMarkdown(previous, current);
    const report = diffMarkdownReport(previous, current, {
      title: file.basename,
      oldLabel: "previous",
      newLabel: "current",
    });
    const md = exportMarkdown(report);
    console.log("NoteDiff report:\n" + md);
    new Notice(
      `NoteDiff: ${summary.added} added, ${summary.removed} removed, ${summary.modified} modified (${summary.severity})`
    );
  }
}
