import {
  Plugin,
  Notice,
  TFile,
  FuzzySuggestModal,
  FuzzyMatch,
  Modal,
  MarkdownRenderer,
  App,
  Component,
} from "obsidian";
import { diffMarkdown, diffMarkdownReport, exportMarkdown } from "@notediff/core";

/** Modal that lets the user pick a previous-version note from the vault. */
class PreviousVersionModal extends FuzzySuggestModal<TFile> {
  private readonly currentPath: string;
  private readonly onPick: (file: TFile) => void;

  constructor(app: App, currentPath: string, onPick: (file: TFile) => void) {
    super(app);
    this.currentPath = currentPath;
    this.onPick = onPick;
    this.setPlaceholder("Choose a previous version note…");
  }

  getItems(): TFile[] {
    return this.app.vault.getMarkdownFiles().filter((f) => f.path !== this.currentPath);
  }

  getItemText(file: TFile): string {
    return file.path;
  }

  renderSuggestion(match: FuzzyMatch<TFile>, el: HTMLElement): void {
    el.createEl("div", { text: match.item.path });
  }

  onChooseItem(item: TFile): void {
    this.onPick(item);
  }
}

/** Modal that renders the diff report for the current note. */
class ReportModal extends Modal {
  private readonly reportMarkdown: string;
  private readonly title: string;

  constructor(app: App, title: string, reportMarkdown: string) {
    super(app);
    this.title = title;
    this.reportMarkdown = reportMarkdown;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("notediff-modal");
    contentEl.createEl("h2", { text: this.title });
    const body = contentEl.createDiv({ cls: "notediff-report" });
    const component = new Component();
    component.load();
    this.registerComponent(component);
    void MarkdownRenderer.render(this.app, this.reportMarkdown, body, "", component);
    const footer = contentEl.createDiv({ cls: "notediff-footer" });
    const saveBtn = footer.createEl("button", { text: "Save report as note" });
    saveBtn.addEventListener("click", () => {
      void this.saveReport();
    });
  }

  onClose(): void {
    for (const c of this.components) c.unload();
    this.components = [];
    this.contentEl.empty();
  }

  private registerComponent(component: Component): void {
    this.components.push(component);
  }

  private components: Component[] = [];

  private async saveReport(): Promise<void> {
    const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    const path = `NoteDiff-report-${stamp}.md`;
    try {
      await this.app.vault.create(path, this.reportMarkdown);
      new Notice(`NoteDiff: report saved to ${path}`);
      this.close();
    } catch (err) {
      new Notice(`NoteDiff: could not save report (${String(err)})`);
    }
  }
}

export default class NoteDiffPlugin extends Plugin {
  async onload() {
    this.addCommand({
      id: "diff-current-note",
      name: "Diff current note against a chosen previous version",
      callback: () => this.diffCurrentNote(),
    });
  }

  private diffCurrentNote(): void {
    const file = this.app.workspace.getActiveFile();
    if (!(file instanceof TFile)) {
      new Notice("NoteDiff: no active note");
      return;
    }
    new PreviousVersionModal(this.app, file.path, (previous) => {
      void this.runDiff(file, previous);
    }).open();
  }

  private async runDiff(current: TFile, previous: TFile): Promise<void> {
    try {
      const [currentText, previousText] = await Promise.all([
        this.app.vault.read(current),
        this.app.vault.read(previous),
      ]);
      const { summary } = diffMarkdown(previousText, currentText);
      const report = diffMarkdownReport(previousText, currentText, {
        title: current.basename,
        oldLabel: previous.basename,
        newLabel: current.basename,
      });
      const md = exportMarkdown(report);
      new ReportModal(this.app, `NoteDiff: ${current.basename}`, md).open();
      new Notice(
        `NoteDiff: ${summary.added} added, ${summary.removed} removed, ${summary.modified} modified (${summary.severity})`
      );
    } catch (err) {
      new Notice(`NoteDiff: diff failed (${String(err)})`);
    }
  }
}
