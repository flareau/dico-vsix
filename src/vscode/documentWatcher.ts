import * as vscode from "vscode";
import { analyzeDocument } from "../core/analyzer";
import { InspectorViewProvider } from "../views/inspectorViewProvider";
import { toVsDiagnostics } from "./diagnostics";

const TYPING_DEBOUNCE_MS = 250;

export function registerDocumentWatcher(
  context: vscode.ExtensionContext,
  collection: vscode.DiagnosticCollection,
  inspector: InspectorViewProvider
): void {
  const pending = new Map<string, NodeJS.Timeout>();

  const cancel = (doc: vscode.TextDocument): void => {
    const key = doc.uri.toString();
    clearTimeout(pending.get(key));
    pending.delete(key);
  };

  const refresh = (doc: vscode.TextDocument): void => {
    if (doc.languageId !== "dico") return;
    cancel(doc);

    const result = analyzeDocument(doc.getText());
    collection.set(doc.uri, toVsDiagnostics(result.diagnostics));

    // Other documents (background opens, split editors, diff views, Validate Workspace)
    // get diagnostics but must not take over the inspector.
    if (doc === vscode.window.activeTextEditor?.document) {
      inspector.update(doc.uri, result);
    }
  };

  const refreshSoon = (doc: vscode.TextDocument): void => {
    if (doc.languageId !== "dico") return;
    cancel(doc);
    pending.set(doc.uri.toString(), setTimeout(() => refresh(doc), TYPING_DEBOUNCE_MS));
  };

  if (vscode.window.activeTextEditor) {
    refresh(vscode.window.activeTextEditor.document);
  }

  // Diagnostics are kept for closed files (so Validate Workspace results stay in the
  // Problems view) and removed when the file is deleted, or when an untitled one is closed.
  const fileWatcher = vscode.workspace.createFileSystemWatcher("**/*.dico", true, true, false);

  context.subscriptions.push(
    fileWatcher,
    fileWatcher.onDidDelete((uri) => collection.delete(uri)),
    vscode.workspace.onDidOpenTextDocument(refresh),
    vscode.workspace.onDidChangeTextDocument((event) => refreshSoon(event.document)),
    vscode.workspace.onDidCloseTextDocument((doc) => {
      cancel(doc);
      if (doc.isUntitled) collection.delete(doc.uri);
    }),
    vscode.window.onDidChangeActiveTextEditor((editor) => {
      if (editor) refresh(editor.document);
    }),
    { dispose: () => pending.forEach((timer) => clearTimeout(timer)) }
  );
}
