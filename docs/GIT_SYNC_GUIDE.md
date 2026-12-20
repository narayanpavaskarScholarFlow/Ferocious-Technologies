# Git Synchronization Protocol v2.5

This document serves as the master authority for maintaining the connection between the **DATUM AXIS ERP** workspace and the remote GitHub repository.

## 01. Diagnostic Matrix
Status check performed at the industrial gateway. 

- **Local Path**: `/home/user/studio`
- **Active Branch**: `develop`
- **Protection Status**: UNLOCKED_FOR_DEV

## 02. Safe Synchronization Sequence
To prevent "Matrix Collisions" (merge conflicts), execute this sequence strictly:

1. **Verify Local Integrity**:
   ```bash
   git status
   ```

2. **Pull Baseline Reference**:
   ```bash
   git pull origin develop
   ```

3. **Stage Authorized Mutations ONLY**:
   ```bash
   git add [specific-file-path]
   ```

4. **Commit with Protocol ID**:
   ```bash
   git commit -m "CR-[ID]: [Specific Module Change Description]"
   ```

5. **Transmit to Remote Node**:
   ```bash
   git push origin develop
   ```

## 03. Maintenance Rules
- **Do NOT** force push (`-f`) under any circumstances.
- **Always** ensure uncommitted work is stashed or committed before pulling.
- **Commit History** must be preserved to maintain the industrial audit trail.

---
**Status**: LOCAL_HEALTHY | REMOTE_CONNECTED | DEVELOP_ACTIVE