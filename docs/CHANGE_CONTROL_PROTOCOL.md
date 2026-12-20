# Change Control Protocol v1.0
## DATUM AXIS ERP

### 01. Non-Negotiable Core Policy
The entire DATUM AXIS ERP is **PROTECTED BY DEFAULT**. No source code modification, UI redesign, or logic mutation is permitted without an explicit, approved Change Request from the System Owner.

### 02. Default Status: LOCKED
All existing modules, pages, components, and database schemas are in a permanent development lock on the `main` branch.
- **Normal Operations**: Fully functional for business activities.
- **Development Operations**: Directed to the `develop` branch.

### 03. Authorized Change Workflow
Every modification sequence must adhere to the following lifecycle:
1. **Change Request (CR)**: Identify the exact module, page, and component.
2. **Branch Allocation**: All work must be performed on `develop` or associated feature branches.
3. **Impact Assessment**: Verify that no unrelated functionality or layout is affected.
4. **Smallest Unit Principle**: Implement only the minimum code required for the approved scope.
5. **Fidelity Check**: Confirm existing data, calculations, and styles remain intact.
6. **Mandatory Relock**: Restore protection after the modification is merged to `main`.

### 04. AI Interaction Rules (Firebase Studio)
- **No Unsolicited Redesign**: Do not "improve" visuals unless requested.
- **No Refactoring**: Do not change naming conventions or component structures.
- **No Deletion**: Never remove features that appear "unused" to you.
- **Data Protection**: Never reset Firestore or modify unrelated collections.

### 05. Manual Repository Safeguards (Owner Action Required)
To enforce this protocol at the repository level, the Owner should:
- Enable **Branch Protection** on the `main` branch in GitHub.
- Require **PR Approval** for all merges from `develop`.
- Configure **Approval Checks** for any merge requests.

---
**STATUS**: DEVELOP_BRANCH_ACTIVE | GOVERNANCE_ACTIVE | FIDELITY_VERIFIED