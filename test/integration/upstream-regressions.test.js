const { describe, beforeEach, it } = require("node:test");
const assert = require("node:assert/strict");
describe("AutoHotkey upstream parser regressions", () => {
  let editor;

  beforeEach(async (t) => {
    editor = await globalThis.grammarFixtures.open(t, "language-ahkpp", "source.ahk");
  });

  it("keeps every scoped declaration in its own declarator", async () => {
    editor.setText("global first := 1, second := 2, third\n");
    assert.equal(await editor.whenGrammarSettled(), true);
    const root = editor.getSyntaxNodeAtBufferPosition([0, 0], (node) => !node.parent);
    assert.equal(root.hasError, false);
    assert.deepEqual(
      root
        .descendantsOfType("variable_declarator")
        .map((node) => node.childForFieldName("name").text),
      ["first", "second", "third"],
    );
  });

  it("keeps directive comments inside array and object literals", async () => {
    editor.setText(
      "values := [\n  ;@region Values\n  1, rest* ;@endregion\n]\n" +
        "point := {\n  ;@region Point\n  x: 1, ;@endregion\n}\n",
    );
    assert.equal(await editor.whenGrammarSettled(), true);
    const root = editor.getSyntaxNodeAtBufferPosition([0, 0], (node) => !node.parent);
    assert.equal(root.hasError, false);
    assert.equal(root.descendantsOfType("directive_comment").length, 4);
    assert.equal(root.descendantsOfType("array_expansion_operation")[0].text, "rest*");
    assert.equal(root.descendantsOfType("object_literal_member")[0].text, "x: 1");
  });
});
