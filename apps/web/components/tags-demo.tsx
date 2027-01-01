"use client";

import { TagSelector } from "@patternmode/tags";
import type { TagItem } from "@patternmode/tags";
import { useState } from "react";

import { createTag, findTagOption, tagOptions } from "./tags-items";

import "@patternmode/tags/styles.css";
import "./tags-demo.css";

export const TagsDemo = () => {
  const [tags, setTags] = useState<TagItem[]>([
    findTagOption("accessible"),
    findTagOption("keyboard-first"),
  ]);

  return (
    <div className="tags-demo">
      <span className="tags-demo-label">Project tags</span>
      <TagSelector
        aria-label="Project tags"
        onChange={setTags}
        onCreateItem={createTag}
        options={tagOptions}
        placeholder="Select tags"
        value={tags}
        wrap
      />
    </div>
  );
};
