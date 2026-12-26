const { describe, beforeEach, it } = require("node:test");
const assert = require("node:assert/strict");
describe("language-ahkpp", () => {
  beforeEach(async () => {
    await lumine.packages.activatePackage("language-ahkpp");
  });

  it("loads a single AutoHotkey grammar", () => {
    const grammar = lumine.grammars.grammarForScopeName("source.ahk");

    assert.ok(grammar);
    assert.equal(grammar.name, "AutoHotkey");
    assert.equal(grammar.type, "tree-sitter");
    assert.ok(!lumine.grammars.grammarForScopeName("source.ahk1"));
    assert.ok(!lumine.grammars.grammarForScopeName("source.ahk2"));
  });

  it("selects AutoHotkey for every .ahk file", () => {
    const withoutRequires = lumine.grammars.selectGrammar("legacy.ahk", "MsgBox, Hello\n");
    const withRequires = lumine.grammars.selectGrammar("script.ahk", "#Requires AutoHotkey v2.0\n");

    assert.equal(withoutRequires.scopeName, "source.ahk");
    assert.equal(withRequires.scopeName, "source.ahk");
  });

  describe("scoped settings", () => {
    it("indents the body of a block", async () => {
      const editor = await lumine.workspace.open("script.ahk");
      assert.equal(editor.getGrammar().scopeName, "source.ahk");

      editor.setText('if (x) {\nMsgBox "Hello"\n}');
      await editor.languageMode.ready;
      editor.autoIndentBufferRows(0, editor.getLineCount() - 1);
      assert.equal(editor.lineTextForBufferRow(1), '  MsgBox "Hello"');
      assert.equal(editor.lineTextForBufferRow(2), "}");
    });

    it("comments a line with a semicolon", async () => {
      const editor = await lumine.workspace.open("script.ahk");
      editor.setText('MsgBox "Hello"');
      await editor.languageMode.ready;
      editor.toggleLineCommentsForBufferRows(0, 0);
      assert.equal(editor.lineTextForBufferRow(0), '; MsgBox "Hello"');
    });
  });
});
