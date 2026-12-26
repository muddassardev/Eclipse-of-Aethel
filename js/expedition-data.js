(function (root) {
  const chapters = [
  [
    "Emberfall survey",
    "The old road remembers the first dawn.",
    [
      [
        "Plaza Lantern",
        25,
        49,
        "sol",
        "Restore the weight of the village lantern."
      ],
      [
        "Reed Whisper",
        39,
        49,
        "luna",
        "Listen to the reeds for a lost route."
      ],
      [
        "Road Marker",
        50,
        46,
        "sol",
        "Raise the fallen road marker."
      ],
      [
        "Meadow Echo",
        60,
        49,
        "luna",
        "Read the echo beneath the grass."
      ]
    ]
  ],
  [
    "Frostspine survey",
    "The mountain keepers left a record in light.",
    [
      [
        "Ascent Seal",
        56,
        30,
        "sol",
        "Brace the cracked ascent seal."
      ],
      [
        "Lake Echo",
        65,
        16,
        "luna",
        "Listen to the island's memory."
      ],
      [
        "Ridge Weight",
        76,
        22,
        "sol",
        "Balance the ridge mechanism."
      ],
      [
        "Summit Whisper",
        78,
        8,
        "luna",
        "Reveal the summit inscription."
      ]
    ]
  ],
  [
    "Ruins survey",
    "The submerged engineers hid a second history.",
    [
      [
        "Outer Keel",
        69,
        51,
        "sol",
        "Align the entrance counterweight."
      ],
      [
        "Treasury Echo",
        71,
        58,
        "luna",
        "Read the treasury's memory."
      ],
      [
        "Inner Anchor",
        81,
        52,
        "sol",
        "Restore the inner anchor."
      ],
      [
        "Vault Echo",
        94,
        62,
        "luna",
        "Recover the vault's final testimony."
      ]
    ]
  ],
  [
    "Citadel survey",
    "The crown's history is written across the approaches.",
    [
      [
        "Southern Anchor",
        87,
        36,
        "sol",
        "Restore the southern waylight."
      ],
      [
        "Courtyard Echo",
        99,
        29,
        "luna",
        "Read the courtyard's silent record."
      ],
      [
        "Throne Anchor",
        96,
        20,
        "sol",
        "Align the throne room mechanism."
      ],
      [
        "Crown Echo",
        108,
        16,
        "luna",
        "Reveal the crown's last memory."
      ]
    ]
  ]
].map(([name, story, sites], chapter) => ({
    name, story, sites: sites.map(([name, x, y, form, description], index) => ({
      id: chapter + '-' + index, chapter, name, x, y, form, description
    }))
  }));
  const data = { chapters, sites: chapters.flatMap(c => c.sites) };
  if (typeof module !== 'undefined' && module.exports) module.exports = data;
  else root.AethelExpeditionData = data;
})(globalThis);



