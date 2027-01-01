"""Chain facts shared by the scripts that read poidh's platform-wide list.

`bounties.fetchAll` ignores its `chainId` argument: it returns bounties from
every chain poidh runs on. Checked 2027-01-01, when one scan held 107 Base,
5 Ethereum mainnet and 5 Arbitrum bounties. A bounty id is only unique WITHIN a
chain, so bounty 53 on mainnet and bounty 53 on Base are two different
bounties. Anything that builds a link, looks a bounty up, or de-dupes must use
the bounty's own chain id, never a default.

Slugs are poidh's own, from poidh-app src/utils/config.ts.
"""

CHAIN_SLUGS = {
    1: "mainnet",
    42161: "arbitrum",
    8453: "base",
    666666666: "degen",
}


def bounty_url(chain_id, bounty_id) -> str | None:
    """poidh.xyz page for a bounty, or None for a chain this file does not know.

    None rather than a guess: a link to the wrong chain opens a different, real
    bounty, which is worse than no link.
    """
    slug = CHAIN_SLUGS.get(chain_id)
    if slug is None:
        return None
    return f"https://poidh.xyz/{slug}/bounty/{bounty_id}"
