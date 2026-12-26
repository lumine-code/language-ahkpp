const { describe, beforeEach, afterEach, it } = require("node:test");
const assert = require("node:assert/strict");
describe("ahkpp conservative indentation", () => {
  let editor;
  beforeEach(async () => {
    editor = null;

    await lumine.packages.activatePackage("language-ahkpp");
  });
  afterEach(() => editor?.destroy());
  async function start(file, text) {
    if (!editor || !editor.getPath()?.endsWith(file)) {
      editor?.destroy();
      editor = await lumine.workspace.open(file);
    }
    editor.update({ autoIndent: true, tabLength: 2, softTabs: true });
    editor.setText(text);
    assert.equal(await editor.whenGrammarSettled(), true);
  }
  describe("ahk", () => {
    it("indents Enter inside a block", async () => {
      await start("indentation.ahk", "Test() {\n}");
      editor.setCursorBufferPosition([0, Infinity]);
      await editor.insertNewline();
      assert.equal(editor.lineTextForBufferRow(1), "  ");
    });
    it("dedents a typed closing brace", async () => {
      await start("indentation.ahk", 'Test() {\n  Run("hi")\n  ');
      editor.setCursorBufferPosition([2, Infinity]);
      await editor.insertText("}", { autoIndent: true, autoDecreaseIndent: true });
      await editor.whenGrammarSettled();
      assert.equal(editor.lineTextForBufferRow(2), "}");
    });
    it("reindents a body and its closing delimiter once", async () => {
      await start("indentation.ahk", 'Test() {\nRun("hi")\n}');
      await editor.autoIndentBufferRows(0, 2);
      assert.equal(editor.getText(), 'Test() {\n  Run("hi")\n}');
    });
    it("does not add indent after a complete one-line block or delimiters in a comment", async () => {
      for (const text of ['Test() { Run("hi") }', "; { [ ("]) {
        await start("indentation.ahk", text);
        editor.moveToEndOfLine();
        await editor.insertNewline();
        assert.equal(editor.lineTextForBufferRow(1), "");
      }
    });
    it("preserves multiline comment interiors during reindent", async () => {
      const source = "/* first\n      { [ (\n  last */";
      await start("indentation.ahk", source);
      await editor.autoIndentBufferRows(0, editor.getLastBufferRow());
      assert.equal(editor.getText(), source);
    });
  });

  it("keeps quoted recovery punctuation from indenting the next row", async () => {
    for (const source of [
      'value := "{',
      'value := "(',
      'value := "[',
      "value := '{",
      'value := "a`"{',
    ]) {
      await start("recovery.ahk", source);
      editor.setCursorBufferPosition([0, Infinity]);
      await editor.insertNewline();
      assert.equal(editor.lineTextForBufferRow(1), "", source);
    }
  });

  it("retains the current margin while entering recovered literal text", async () => {
    await start("recovery.ahk", 'Test() {\n  value := "{');
    editor.setCursorBufferPosition([1, Infinity]);
    await editor.insertNewline();
    assert.equal(editor.lineTextForBufferRow(2), "  ");
  });

  it("retains indentation for real incomplete containers and interpolation", async () => {
    for (const source of ["Test() {", "value := [", 'Call("done", [']) {
      await start("recovery.ahk", source);
      editor.setCursorBufferPosition([0, Infinity]);
      await editor.insertNewline();
      assert.equal(editor.indentationForBufferRow(1), 1, source);
    }
  });
});
