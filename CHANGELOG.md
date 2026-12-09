# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- New toolbar design
- Project structure and initial files
- Custom context menu for layers list
- Checkerboard background for drawing area
- Handle input in input-controller
- Handle workspace view in viewport
- Undo/redo functionality

### Changed
- Make workspace, toolManager singletons
- Make layers list follow canvas edge
- Remove singleton pattern from toolManager and workspace

### Fixed
- First render slowness
- Draw stopping before canvas edge when going outside the canvas
- Hover not starting after submit when cursor is on canvas