// Usage: node scripts/changelog.mjs add <version> < generated-notes.md
//        node scripts/changelog.mjs notes <version>
import { readFileSync, writeFileSync } from "node:fs";
import { text } from "node:stream/consumers";

/**
 * Turn GitHub's generated release notes into changelog bullets.
 * @param {string} generated The body returned by GitHub's generate-notes API.
 * @returns {string} One bullet per pull request.
 */
export function toBullets(generated) {
  const entry =
    /^\* (?<title>.+) by @\S+ in (?<url>https:\/\/\S+\/pull\/(?<number>\d+))$/gmu;

  return Array.from(
    generated.matchAll(entry),
    ({ groups }) => `- ${groups?.title} ([#${groups?.number}](${groups?.url}))`,
  ).join("\n");
}

/**
 * Add a version's section above the previous release.
 * @param {string} changelog The current changelog.
 * @param {string} version The version being released.
 * @param {string} bullets The section's content.
 * @returns {string} The updated changelog.
 */
export function addSection(changelog, version, bullets) {
  const position = changelog.search(/^## /mu);
  if (position === -1) {
    throw new Error("CHANGELOG.md has no release sections");
  }

  return `${changelog.slice(0, position)}## ${version}\n\n${bullets}\n\n${changelog.slice(position)}`;
}

/**
 * Read one version's section, without its heading.
 * @param {string} changelog The current changelog.
 * @param {string} version The version to look up.
 * @returns {string} The section's content.
 */
export function readSection(changelog, version) {
  const section = changelog
    .split(/^## /mu)
    .slice(1)
    .find((candidate) => candidate.split("\n", 1)[0].trim() === version);
  const notes = section?.split("\n").slice(1).join("\n").trim();
  if (!notes) {
    throw new Error(`CHANGELOG.md has no notes for ${version}`);
  }

  return notes;
}

if (import.meta.main) {
  const [command, version] = process.argv.slice(2);
  const changelog = readFileSync("CHANGELOG.md", "utf8");
  if (command === "add" && version) {
    const bullets = toBullets(await text(process.stdin));
    if (!bullets) {
      throw new Error("No pull requests have merged since the last release");
    }

    writeFileSync("CHANGELOG.md", addSection(changelog, version, bullets));
  } else if (command === "notes" && version) {
    console.log(readSection(changelog, version));
  } else {
    throw new Error("Usage: changelog.mjs <add|notes> <version>");
  }
}
