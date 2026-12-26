const { describe, beforeEach, it } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

describe("AutoHotkey sample fixture", () => {
  beforeEach(async () => {
    await lumine.packages.activatePackage("language-ahkpp");
  });

  it("parses and highlights representative AutoHotkey syntax", async () => {
    const editor = await lumine.workspace.open(
      path.join(__dirname, "../../spec/fixtures", "sample.ahk"),
    );
    await editor.languageMode.ready;

    const scopesAt = (needle, offset = 0) => {
      const index = editor.getText().indexOf(needle);
      assert.notEqual(index, -1);
      const position = editor.getBuffer().positionForCharacterIndex(index + offset);
      return editor.scopeDescriptorForBufferPosition(position).getScopesArray();
    };

    assert.equal(editor.getGrammar().scopeName, "source.ahk");
    assert.ok(scopesAt("#Requires", 1).includes("keyword.control.directive.ahk"));
    assert.ok(scopesAt("Greet(name").includes("entity.name.function.ahk"));
    assert.ok(scopesAt("; Hotkeys").includes("comment.line.semicolon.ahk"));
    assert.ok(scopesAt("Rectangle extends").includes("entity.name.type.class.ahk"));
  });
});
