---
title: application
description: Creates an Astro application in the workspace, or registers an Astro project that is already there.
sidebar:
  order: 2
---

## Options

| Option            | Type   | Default       | Description                                                   |
| ----------------- | ------ | ------------- | ------------------------------------------------------------- |
| `name` (required) | string | none          | Application name, the first positional argument.              |
| `directory`       | string | `apps/<name>` | Directory of the application, relative to the workspace root. |
| `tags`            | string | none          | Comma-separated tags added to the project.                    |
