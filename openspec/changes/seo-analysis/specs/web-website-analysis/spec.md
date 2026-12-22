## MODIFIED Requirements

### Requirement: Users can read the findings

The web app SHALL list the findings of the latest completed analysis grouped by module, from most to least severe, with the number of findings per severity in each module.

#### Scenario: Finding details

- **WHEN** the user opens a finding
- **THEN** they see what was found, why it matters, how to fix it, the evidence and a reference link

#### Scenario: Severity without colour

- **WHEN** a finding is shown
- **THEN** its severity is written as text and does not depend on colour alone

#### Scenario: No findings

- **WHEN** the analysis covered a module and found nothing
- **THEN** its section says that no issues were found in that module

#### Scenario: Module not covered

- **WHEN** the latest completed analysis did not cover a module
- **THEN** its section says so and suggests analyzing again, without claiming that there are no issues

#### Scenario: Untrusted evidence

- **WHEN** the evidence contains HTML or scripts sent by the analyzed website
- **THEN** it is shown as plain text and never executed
