const { describe, before, after, beforeEach, afterEach, it } = require("node:test");
const assert = require("node:assert/strict");
describe("ahkpp editing settings", () => {
  let editor, pairingWasActive, snippetsWereActive;
  before(() => {
    pairingWasActive = lumine.packages.isPackageActive("bracket-matcher");
    snippetsWereActive = lumine.packages.isPackageActive("snippets");
  });
  after(async () => {
    if (!pairingWasActive) await lumine.packages.deactivatePackage("bracket-matcher");
    if (!snippetsWereActive) await lumine.packages.deactivatePackage("snippets");
  });
  beforeEach(async () => {
    editor = null;
    await lumine.packages.activatePackage("language-ahkpp");
    await lumine.packages.activatePackage("bracket-matcher");
  });
  afterEach(() => editor?.destroy());
  async function start(scope, text = "value") {
    editor ??= await lumine.workspace.open();
    editor.setGrammar(lumine.grammars.grammarForScopeName(scope));
    editor.setText(text);
    assert.equal(await editor.whenGrammarSettled(), true);
    editor.update({ autoIndent: false });
  }
  for (const [scope, line] of [["source.ahk", ";"]]) {
    it("exposes safe line comment metadata in " + scope, async () => {
      await start(scope);
      assert.deepEqual(await editor.getCommentDelimitersForBufferPosition([0, 0]), {
        line,
        block: undefined,
      });
      await editor.toggleLineCommentsForBufferRows(0, 0);
      assert.equal(editor.getText(), line + " value");
      await editor.toggleLineCommentsForBufferRows(0, 0);
      assert.equal(editor.getText(), "value");
    });
    it("does not offer line-bound block markers to inline snippets in " + scope, async () => {
      const snippets = (await lumine.packages.activatePackage("snippets")).mainModule;
      await start(scope, "value := 1");
      editor.setCursorBufferPosition([0, Infinity]);
      await snippets.expandSnippet(editor, " ${BLOCK_COMMENT_START}note${BLOCK_COMMENT_END}");
      assert.equal(editor.getText(), "value := 1 note");

      await start(scope, "value := 1");
      editor.setCursorBufferPosition([0, Infinity]);
      await snippets.expandSnippet(editor, " ${LINE_COMMENT} note");
      assert.equal(editor.getText(), "value := 1 ; note");
      assert.equal(await editor.whenGrammarSettled(), true);
      assert.ok(
        editor
          .scopeDescriptorForBufferPosition([0, 14])
          .getScopesArray()
          .includes("comment.line.semicolon.ahk"),
      );
    });
  }
  it("pairs valid punctuation without duplicating unsupported quote or escape characters", async () => {
    for (const [scope, character, expected] of [
      ["source.ahk", "`", "`"],
      ["source.ahk", '"', '""'],
      ["source.ahk", "'", "''"],
    ]) {
      await start(scope, "");
      await editor.insertText(character, { autoIndent: false, autoDecreaseIndent: false });
      await editor.whenGrammarSettled();
      assert.equal(editor.getText(), expected, scope + " " + character);
    }
  });
});
