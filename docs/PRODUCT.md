# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Kinora serves family members who want to keep track of relatives and preserve family heritage. They may know someone’s nickname and birthplace but have only a rough idea of when that person was born. They need to record what they know now and refine it as relatives share more.

## Product Purpose

Help families remember who their relatives are, understand how they are connected, and pass that knowledge on. A family member should be able to find a person, trace the relationship, read the memories and sources behind the record, and recover the archive after losing a device if they have saved a backup elsewhere.

## Operating Context

The family tree is the main workspace. Selecting a person opens their profile. The relationship finder traces a path through recorded parents. The calendar brings birthdays and memorial dates back each year. The map connects people to birthplaces, residences, and places of death.

## Capabilities and Constraints

- React Flow arranges people by generation and birth date. Each record supports up to two parents. Sharing a child establishes co-parenthood without establishing marriage.
- Profiles can include portraits, other names, contact details, ancestry, occupation, biography, memories, and sources. Birth dates may be exact, partial, approximate, a range, or unknown.
- The calendar needs a known day and month. A birthday without a known year has no age. The map uses a bundled city index and supports manual pins.
- The current tree and up to 20 previous versions live in the browser. Local history is unencrypted and can be lost when site data is cleared.
- PDF and PNG share a visual tree. JSON carries editable profiles and photos in plain text. Password-protected backup files support recovery outside the browser. The password is required for restoration.
- Open decisions include whether one person maintains the archive or relatives edit it together, and whether future versions support accounts, private sync, or cloud storage.

## Brand Commitments

Keep the Kinora name and the requested modern, cool workspace aesthetic.

## Evidence on Hand

The Bennett family in `src/data/demoFamily.js` and portraits in `public/demo/portraits/` are sample content. The examples exercise family relationships and life events. They do not establish facts about an actual family.

## Product Principles

1. Preserve uncertainty. Never invent a birth year, age, location, or relationship to complete a record.
2. Make family connections traceable through the people and records that support them.
3. Keep memories and sources attached to the person they describe.
4. Make it clear which files can restore an archive and which contain private information.
