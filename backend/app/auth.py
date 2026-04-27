"""
Authentication services.

This module provides helper functions for validating users
against Active Directory (LDAP).

Authentication flow:
1. Bind using a service account
2. Search for the user DN
3. Attempt bind using user credentials
"""

import os
import sys
from ldap3 import Server, Connection, ALL, SIMPLE

# ---------------------------------------------------------------------------
# Environment configuration
# ---------------------------------------------------------------------------
# These environment variables must be provided at startup.
# The application will fail fast if any are missing.

try:
    AD_SERVER = os.environ["AD_SERVER"].strip()
    BIND_USER = os.environ["BIND_USER"].strip()
    BIND_PASS = os.environ["BIND_PASS"].strip()

except KeyError as ex:
    # Fail fast if mandatory LDAP configuration is missing
    print(f"Missing environment variable: {ex}")
    sys.exit(1)


def validate_user(username: str, password: str) -> bool:
    """
    Validate a user's credentials against Active Directory.
    """
    print(f"[AUTH] validate_user called for '{username}'")

    # -----------------------------------------------------------------------
    # Guard: Prevent empty passwords (prevents anonymous/unauthenticated binds)
    # -----------------------------------------------------------------------
    if not username or not password:
        print(f"[AUTH] FAIL: Missing username or password for '{username}'")
        return False

    # Initialize LDAP server connection
    print(f"[AUTH] Connecting to server: {AD_SERVER}")
    server = Server(AD_SERVER, get_info=ALL)

    try:
        # -----------------------------------------------------------------------
        # Step 1: Bind using service account
        # -----------------------------------------------------------------------
        print(f"[AUTH] Step 1: Binding with service account '{BIND_USER}'")
        conn = Connection(
            server,
            user=BIND_USER,
            password=BIND_PASS,
            authentication=SIMPLE,
            auto_bind=True
        )
        print(f"[AUTH] Step 1: Service account bind SUCCESS. Server info obtained: {server.info is not None}")
    except Exception as e:
        print(f"[AUTH] Step 1 FAIL: Service account bind error: {e}")
        return False

    # -----------------------------------------------------------------------
    # Step 2: Search for user's distinguished name (DN)
    # -----------------------------------------------------------------------
    search_base = "DC=currenciesdirect,DC=local"
    search_filter = f"(sAMAccountName={username})"
    print(f"[AUTH] Step 2: Searching for user. Base='{search_base}', Filter='{search_filter}'")

    conn.search(
        search_base,
        search_filter,
        attributes=["distinguishedName"]
    )

    print(f"[AUTH] Step 2: Search result: {conn.result}")
    print(f"[AUTH] Step 2: Entries found: {len(conn.entries)}")

    # User not found in Active Directory
    if not conn.entries:
        print(f"[AUTH] Step 2 FAIL: User '{username}' not found in AD")
        return False

    user_dn = conn.entries[0].distinguishedName.value
    print(f"[AUTH] Step 2 SUCCESS: User '{username}' found at DN: {user_dn}")

    # -----------------------------------------------------------------------
    # Step 3: Verify user credentials by attempting a bind
    # -----------------------------------------------------------------------
    print(f"[AUTH] Step 3: Attempting bind as user DN: '{user_dn}'")
    try:
        user_conn = Connection(
            server,
            user=user_dn,
            password=password,
            authentication=SIMPLE,
            raise_exceptions=False  # We manually inspect the result below
        )

        bind_ok = user_conn.bind()

        # IMPORTANT: ldap3's bind() boolean return is NOT reliable on its own.
        # When the LDAP server is unreachable (e.g. EKS firewall blocks port 389),
        # ldap3 can return True from bind() even though no authentication occurred.
        #
        # The ONLY authoritative proof of success is result['description'] == 'success',
        # which is only set when the AD server explicitly confirms valid credentials.
        result_desc = (user_conn.result or {}).get("description", "").lower()
        authenticated = bind_ok and result_desc == "success"

        print(
            f"[AUTH] Step 3: bind_ok={bind_ok}, "
            f"result_desc='{result_desc}', "
            f"authenticated={authenticated}, "
            f"full_result={user_conn.result}"
        )

        if authenticated:
            print(f"[AUTH] SUCCESS: User '{username}' authenticated")
        else:
            print(f"[AUTH] FAIL: Invalid credentials for '{username}'")

        return authenticated

    except Exception as e:
        print(f"[AUTH] Step 3 FAIL: LDAP user bind exception for '{username}': {e}")
        return False

