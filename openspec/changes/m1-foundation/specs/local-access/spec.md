# Spec Delta

## Purpose

Defines how I reach the web app: only from my own Mac, with no login. No other device can read my data through the app. What the app itself sends to Claude is defined by the features that call it.

## ADDED Requirements

### Requirement: Reachable only from this Mac
The web app SHALL accept connections only from the Mac it runs on. Connections from any other device MUST fail.

#### Scenario: Opening the app on the Mac
- **WHEN** I open the app's address in a browser on the Mac that runs it
- **THEN** the app loads

#### Scenario: Opening the app from another device
- **WHEN** I open the app's address from another device on the same network
- **THEN** the connection fails

### Requirement: No login
The web app SHALL open every page without a login step.

#### Scenario: First visit
- **WHEN** I open the app on the Mac for the first time
- **THEN** the app shows its pages without asking me to sign in
