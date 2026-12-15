# Plan: <Feature name>

## Summary

What will be built, in a few sentences, and the spec it implements (`specs/<slug>/spec.md`). Name implementation choices the spec deliberately left open.

## Architecture

The runtime pieces and how a request moves through them. Prefer one deployable service and one database unless the spec forces more. Say how conflicts in the spec are enforced, not only checked in the interface.

## Data model

Tables or records, the fields that matter, and the constraints that make illegal states unrepresentable (overlaps, uniqueness, status).

## Interfaces

The operations a client or a staff member can perform. For each: who calls it, the inputs, the success result, and the failure a person sees.

## Risks

The ways this design could break an acceptance criterion, and the mitigation that is part of the design rather than a hope.

## Testing

The cases that must exist before the work is done. Point each case at the criterion it proves. Include at least one conflict or cutoff case from the spec.
