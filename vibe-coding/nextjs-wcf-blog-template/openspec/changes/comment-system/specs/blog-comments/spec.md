# Spec Delta

## Purpose

Defines how visitors comment on blog posts: who may post, how replies are threaded, how
comments are listed, and who may moderate them.

## ADDED Requirements

### Requirement: Guest commenting

The system SHALL allow a visitor who is not signed in to post a comment on a public post
by providing a display name. Email SHALL be optional for guest comments.

#### Scenario: Guest posts a comment

- **WHEN** a signed-out visitor submits a comment with a display name and body on a published post
- **THEN** the system stores the comment attributed to that guest name and it is visible on the post page without requiring an account

#### Scenario: Guest provides only a name

- **WHEN** a signed-out visitor submits a comment with a display name, a body, and no email
- **THEN** the system accepts the comment (email is optional)

#### Scenario: Guest comment without a name is rejected

- **WHEN** a signed-out visitor submits a comment with no display name
- **THEN** the system rejects the submission with a validation error asking for a name

### Requirement: Authenticated user commenting

The system SHALL allow a signed-in user to post a comment with only a body; the comment is
attributed to that user's account.

#### Scenario: Signed-in user posts a comment

- **WHEN** an authenticated user submits a comment body on a published post
- **THEN** the comment is stored and displayed attributed to that user's name and avatar

### Requirement: Nested replies

The system SHALL allow a comment to be created as a reply to another existing comment on
the same post. A reply SHALL belong to the same post as its parent.

#### Scenario: Reply to an existing comment

- **WHEN** a commenter submits a comment with a valid parent comment id and the parent's post matches the target post
- **THEN** the comment is stored as a child of that parent and appears nested under it

#### Scenario: Cross-post reply is rejected

- **WHEN** a commenter submits a reply whose parent comment belongs to a different post than the target post
- **THEN** the system rejects the submission

#### Scenario: Unknown parent is rejected

- **WHEN** a commenter submits a reply whose parent comment id does not exist
- **THEN** the system rejects the submission

### Requirement: Comment listing and pagination

The system SHALL list visible comments for a post ordered by creation time. The system
SHALL support pagination so a caller can retrieve a bounded page of comments.

#### Scenario: Fetch comments for a post

- **WHEN** a caller requests the comments for a post
- **THEN** the system returns the non-hidden comments for that post oldest-first

#### Scenario: Paginated listing

- **WHEN** a caller requests a page of comments with a limit
- **THEN** the system returns at most that many comments plus a cursor indicating whether more remain

### Requirement: Guest moderation restrictions

A guest's comment SHALL be hideable or deletable by an admin. The system SHALL NOT allow a
guest to moderate a comment.

#### Scenario: Admin hides a guest comment

- **WHEN** an admin requests hiding a comment that was posted by a guest
- **THEN** the comment becomes hidden and no longer appears in public listings

### Requirement: Author self-moderation

The author of a comment SHALL be able to hide or delete their own comment. This SHALL apply
to both account-attributed and guest-attributed comments where the author can identify their
own comment.

#### Scenario: Author deletes own comment

- **WHEN** the author of a comment requests deletion of that comment
- **THEN** the system deletes it and it no longer appears

#### Scenario: Author cannot moderate someone else's comment

- **WHEN** a user requests to hide a comment they did not author and is not an admin
- **THEN** the system rejects the request

### Requirement: Admin moderation

An admin SHALL be able to hide or delete any comment on any post.

#### Scenario: Admin hides a comment

- **WHEN** an admin requests hiding a comment
- **THEN** the comment is marked hidden and is excluded from public listings while remaining recoverable until deleted

#### Scenario: Admin deletes a comment

- **WHEN** an admin requests deletion of a comment
- **THEN** the comment is permanently removed

#### Scenario: Non-admin cannot moderate

- **WHEN** a user without the admin role requests to hide or delete a comment they did not author
- **THEN** the system rejects the request with a forbidden response
