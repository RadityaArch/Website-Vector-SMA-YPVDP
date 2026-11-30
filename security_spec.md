# VECTOR Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Admin-Only Mutations & Public Visibility Reads**: Only verified administrators (`isAdmin()` via `/admins/{uid}` or bootstrapped verified admins `niertopian@gmail.com` and `vectorypvdp@gmail.com`) may `create`, `update`, or `delete` documents in `/site_config/landing`, `/site_config/about`, `/projects/{projectId}`, `/documentation/{docId}`, and `/site_media/{mediaId}`.
2. **No Blanket Reads (`list`) Without Resource Constraints**: Every `allow list` rule evaluates `resource.data.visibility == 'public' || isAdmin()` (never `allow list: if true` or `allow read: if isSignedIn()`). Unauthenticated public list queries must filter with `where('visibility', '==', 'public')`.
3. **Strict Path ID & Slug Guard**: Every `{projectId}`, `{docId}`, `{mediaId}`, and `{userId}` path parameter must pass `isValidId(id)` (`<= 128` chars matching `^[a-zA-Z0-9_\-]+$`).
4. **Identity & Temporal Integrity**:
   - `ownerUid` must equal `request.auth.uid` on `create` and remain immutable (`incoming().ownerUid == existing().ownerUid`) on `update`.
   - `createdAt` must equal `request.time` on `create` and remain immutable on `update`.
   - `updatedAt` must always equal `request.time` on both `create` and `update`.
5. **Anti-Update-Gap & Volumetric Caps**: Every string and array is strictly bounded by `.size()` checks matching `firebase-blueprint.json` (e.g., `site_media.dataUrl <= 750000`, `projects.objectives <= 20`, `landing.previewPhotos <= 24`), and both `create` (`hasAll` + `hasOnly`) and `update` (`isValid[Entity](incoming())` + `affectedKeys().hasOnly(...)`) reject unapproved shadow/ghost fields.
6. **PII & RBAC Isolation**: `/admins/{userId}` stores admin email/uid and is readable only by the owning user (`request.auth.uid == userId`) or another verified admin. Self-escalation by creating an arbitrary `/admins/{uid}` doc without being an existing/bootstrapped admin is forbidden.
7. **Public Bulletin Board (`/ideas/{ideaId}`) Anti-Tampering**: Anyone can post a public idea with initial `upvotes: 0`, `downvotes: 0`, `netScore: 0`, `createdAt == request.time`, and bounded `authorName`/`description` sizes. Public updates may only modify `['upvotes', 'downvotes', 'netScore', 'updatedAt']` within `[-1, +1]` step deltas while preserving `netScore == upvotes - downvotes` and immutable author/description fields.

## 2. "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Write (`projects/proj-evil`)**: Anonymous user sends `create` with valid Project fields -> `PERMISSION_DENIED`.
2. **Non-Admin Verified User Write (`site_config/landing`)**: Signed-in user `student@example.com` (`email_verified: true`) tries `update` -> `PERMISSION_DENIED`.
3. **Email Spoofing (`email_verified: false`)**: Attacker signs in with `email: 'niertopian@gmail.com'`, `email_verified: false` -> `PERMISSION_DENIED`.
4. **Shadow / Ghost Field Injection (`projects/proj-1`)**: Admin sends valid Project payload plus `{ "isVerified": true, "secretFlag": 1 }` -> `PERMISSION_DENIED` (`hasOnly` rejects extra key).
5. **OwnerUID Spoofing (`documentation/doc-1`)**: Admin tries creating doc with `ownerUid: "someone-else-uid"` -> `PERMISSION_DENIED`.
6. **Client Timestamp Forgery (`projects/proj-1`)**: Admin creates doc with `createdAt: Timestamp(2020-01-01)` instead of `request.time` -> `PERMISSION_DENIED`.
7. **Immortal `createdAt` Tampering (`site_config/about`)**: Admin updates `about` while mutating `createdAt` -> `PERMISSION_DENIED`.
8. **ID Poisoning (`projects/<1500 char string>`)**: Request targets a 1,500-char document ID or invalid characters `../admin` -> `PERMISSION_DENIED`.
9. **Array Bombing / Denial of Wallet (`site_config/landing`)**: Admin submits `disciplines` list with 50 items or invalid element type `[123]` -> `PERMISSION_DENIED`.
10. **Oversized Media Payload (`site_media/m-1`)**: Admin uploads `dataUrl` exceeding `750000` chars or non-image `mimeType: "text/html"` -> `PERMISSION_DENIED`.
11. **Unconstrained List Scraping (`collection('projects')` without `where`)**: Client issues `getDocs(collection(db, 'projects'))` without `visibility == 'public'` constraint -> `PERMISSION_DENIED`.
12. **Self-Assigned Admin Escalation (`/admins/attackerUid`)**: Non-admin user attempts `setDoc(doc(db, 'admins', auth.uid), { uid: auth.uid, email: 'x@y.com', role: 'admin' })` -> `PERMISSION_DENIED`.
