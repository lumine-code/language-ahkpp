const { describe, beforeEach, afterEach, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { Point } = require("lumine");

describe("AutoHotkey highlight query locality", () => {
  let editor;

  beforeEach(async () => {
    await lumine.packages.activatePackage("language-ahkpp");
    editor = await lumine.workspace.open("parameters.ahk");
  });

  afterEach(() => editor?.destroy());

  async function setUp(text) {
    editor.setText(text);
    await editor.languageMode.ready;
    await editor.languageMode.atTransactionEnd();
  }

  async function capturesForRows(startRow, endRow) {
    const queryCaptures = (await editor.getGrammar().getQuery("highlightsQuery")).captures(
      editor.languageMode.tree.rootNode,
      {
        startPosition: new Point(startRow, 0),
        endPosition: new Point(endRow, 0),
      },
    );
    return queryCaptures;
  }

  it("preserves direct, default, optional, variadic, and empty parameter lists", async () => {
    await setUp("generated(first, second := 2, third?, rest*) {\n}\nempty() {\n}");

    for (const name of ["first", "second", "third", "rest"]) {
      const column = editor.lineTextForBufferRow(0).indexOf(name);
      assert.ok(
        editor
          .scopeDescriptorForBufferPosition([0, column])
          .getScopesArray()
          .includes("variable.parameter.ahk"),
      );
    }
    for (const [row, name] of [
      [0, "generated"],
      [2, "empty"],
    ]) {
      const column = editor.lineTextForBufferRow(row).indexOf(name);
      assert.ok(
        !editor
          .scopeDescriptorForBufferPosition([row, column])
          .getScopesArray()
          .includes("variable.parameter.ahk"),
      );
    }
  });

  it("keeps direct parameters local inside a 6000-row sequence", async () => {
    const lines = ["generated("];
    for (let index = 0; index < 6000; index++) {
      lines.push(`  parameter_${index}${index < 5999 ? "," : ""}`);
    }
    lines.push(") {", "}");
    await setUp(lines.join("\r\n"));

    assert.equal(editor.languageMode.tree.rootNode.hasError, false);
    const captures = await capturesForRows(3000, 3006);
    assert.ok(captures.length <= 32);
    const parameters = captures.filter((capture) => capture.name === "variable.parameter.ahk");
    assert.equal(parameters.length, 6);
    assert.equal(
      parameters.every(
        (capture) =>
          capture.node.startPosition.row >= 3000 && capture.node.startPosition.row < 3006,
      ),
      true,
    );

    const query = fs.readFileSync(
      path.join(__dirname, "../..", "grammars", "autohotkey-highlights.scm"),
      "utf8",
    );
    assert.ok(!query.includes("(param_sequence (identifier)"));
    assert.ok(query.includes("(#is? test.childOfType param_sequence)"));
  });
});
