# Portfolio redesign

An editorial white canvas, procedural point-cloud material study, technical leader lines and handwritten notes. Restrained red accents connect digital and physical layers. The material switch changes to a dark botanical palette. No external JavaScript or image libraries are required.

## Existing content

The original repository contains an Express server, JSON-backed profile and project data, project detail pages, an administrative upload and AI-assisted project editor, and an optional chat endpoint. The committed project list is empty and there are no committed portfolio photographs. Files in uploads/ are excluded from Git; an existing server may have additional content not represented here.

## Changes

The homepage uses index.html, atelier.css and atelier.js. Existing backend, saved data, administration pages, project pages and legacy styles remain unchanged. The four practice threads appear only when the project archive is empty or unavailable. They are not completed case studies. The canvas is an original generative visual study, not a project photograph.

## Collection workflow

Collect the background, date, individual/team status, exact personal contribution, process, original files, completion status and learning for each project. Review generated text before publishing through the existing editor.

## Checks

Run node --check public/atelier.js. Browser rendering, keyboard controls, responsive layouts, project filters, API states and existing editor should be checked with a running server. A GitHub commit alone does not establish a hosted deployment.