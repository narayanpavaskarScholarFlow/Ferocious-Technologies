# Change Control Protocol v1.0
## DATUM AXIS ERP

### 01. Non-Negotiable Core Policy
The entire DATUM AXIS ERP is **PROTECTED BY DEFAULT**. No source code modification, UI redesign, or logic mutation is permitted without an explicit, approved Change Request from the System Owner.

### 02. Default Status: LOCKED
All existing modules, pages, components, and database schemas are in a permanent development lock.
- **Normal Operations**: Fully functional for business activities.
- **Development Operations**: Blocked unless authorized.

### 03. Authorized Change Workflow
Every modification sequence must adhere to the following lifecycle:
1. **Change Request (CR)**: Identify the exact module, page, and component.
2. **Impact Assessment**: Verify that no unrelated functionality or layout is affected.
3. **Smallest Unit Principle**: Implement only the minimum code required for the approved scope.
4. **Fidelity Check**: Confirm existing data, calculations, and styles remain intact.
5. **Mandatory Relock**: Immediately restore protection after the modification is verified.

### 04. AI Interaction Rules (Firebase Studio)
- **No Unsolicited Redesign**: Do not "improve" visuals unless requested.
- **No Refactoring**: Do not change naming conventions or component structures.
- **No Deletion**: Never remove features that appear "unused" to you.
- **Data Protection**: Never reset Firestore or modify unrelated collections.

### 05. Manual Repository Safeguards (Owner Action Required)
To enforce this protocol at the repository level, the Owner should:
- Enable **Branch Protection** on the `main` branch in GitHub.
- Require **Signed Commits** for all authorized development.
- Configure **Approval Checks** for any merge requests.

---
**STATUS**: SYSTEM_LOCKED | GOVERNANCE_ACTIVE | FIDELITY_VERIFIED
