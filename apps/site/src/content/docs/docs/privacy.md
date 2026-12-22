---
title: Privacy
description: What this site counts about its visitors, and what it does not.
---

This site counts visits with Umami, a statistics tool that Geekvetica runs itself at `stats.geekvetica.cloud`. It sets no cookies, so there is no consent banner. The tracker script is served by this site, and the counts are sent to `stats.geekvetica.cloud`.

## What is counted

- Page views.
- Clicks on the copy buttons of the commands on the home page (event `install-copy`, with the command that was copied).
- Clicks on the links to the Geekvetica website (event `credit-click`, with the place of the link).
- Clicks on the links to the source code on GitHub (event `repo-click`) and to the package on npm (event `npm-click`), each with the place of the link.
- With each of these: the page address and title, the referrer (the page you came from), the browser, the operating system, the device type, the screen size and the browser language, and the country, region and city that Umami derives from the IP address.

## What is not stored

- Query strings: the part of an address that starts with `?` is removed in your browser, from the page address and from the referrer, before anything is sent.
- Cookies: none are set, and nothing is kept in your browser for tracking.
- IP addresses: Umami does not store them. It keeps a visitor ID that is hashed and changes every day, so it cannot follow you from one day to the next.
- Names, email addresses and accounts: none are collected. The statistics are not shared or sold.

## Do Not Track and Global Privacy Control

If your browser sends Do Not Track or Global Privacy Control (GPC), the tracker sends nothing: no request reaches `stats.geekvetica.cloud`.

## Where it is counted

Only visits to nx-astro.geekveti.ca are counted. The statistics serve one purpose: to see whether people install the plugin or go on to its source and package, and whether the credits lead visitors to Geekvetica.
