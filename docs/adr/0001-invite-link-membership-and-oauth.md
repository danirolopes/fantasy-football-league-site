# Invite-link membership and OAuth gate

Plate defaults to email-provisioned invites and blocks Google OAuth until an invite is sent. This product instead uses one reusable per-League Invite Link: first activation requires redeeming a valid link (which creates the account and membership); returning Members sign in without a link; `PLATFORM_ADMIN_EMAILS` bypass the gate. Open join and email-invite pipelines are deferred so WhatsApp/Discord sharing stays simple and unsolicited accounts cannot appear.
