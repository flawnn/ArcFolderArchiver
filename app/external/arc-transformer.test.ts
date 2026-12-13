import { describe, expect, it } from "bun:test";
import { type ArcFolder, ArcFolderSchema } from "./models/arc";
import { transformArcToSharedFolder } from "./arc-transformer";

const spaceShareFixture: ArcFolder = {
  shareID: "db12bf26-a70f-4dd0-83d3-f02e68a9e9ae",
  author: "Baran",
  path: "/space/DB12BF26-A70F-4DD0-83D3-F02E68A9E9AE",
  data: {
    space: {
      id: "5fe4c050-fa08-4c94-a10b-9bf54b91adb0",
      title: "ETH - Research",
      containerIDs: [
        "pinned",
        "7c5da6e6-f61b-4993-b07d-eab6e88fe990",
        "unpinned",
        "a7617eca-f8d0-4f8d-be33-f16df014aeb5",
      ],
      customInfo: {
        iconType: {
          emoji_v2: "🔬",
        },
      },
    },
    items: [
      {
        id: "7c5da6e6-f61b-4993-b07d-eab6e88fe990",
        parentID: null,
        childrenIds: ["tab-1", "folder-1", "shared-1"],
        title: null,
        createdAt: 1,
        data: {
          itemContainer: {
            containerType: {
              spaceItems: { _0: "5fe4c050-fa08-4c94-a10b-9bf54b91adb0" },
            },
          },
        },
      },
      {
        id: "a7617eca-f8d0-4f8d-be33-f16df014aeb5",
        parentID: null,
        childrenIds: ["tab-open-1"],
        title: null,
        createdAt: 1,
        data: {
          itemContainer: {
            containerType: {
              spaceItems: { _0: "5fe4c050-fa08-4c94-a10b-9bf54b91adb0" },
            },
          },
        },
      },
      {
        id: "tab-1",
        parentID: "7c5da6e6-f61b-4993-b07d-eab6e88fe990",
        childrenIds: [],
        title: null,
        createdAt: 1,
        data: {
          tab: {
            savedURL: "https://example.com/pinned",
            savedTitle: "Pinned Tab",
          },
        },
      },
      {
        id: "folder-1",
        parentID: "7c5da6e6-f61b-4993-b07d-eab6e88fe990",
        childrenIds: [],
        title: "Research",
        createdAt: 1,
        data: { list: {} },
      },
      {
        id: "shared-1",
        parentID: "folder-1",
        childrenIds: [],
        title: null,
        createdAt: 1,
        data: {
          sharedObject: {
            slug: "folder",
            sidebarData: {
              tab: {
                _0: {
                  rootID: "nested-root",
                  items: [
                    {
                      id: "nested-root",
                      parentID: null,
                      childrenIds: [],
                      title: "EA Global",
                      createdAt: 1,
                      data: { list: {} },
                    },
                  ],
                },
              },
            },
          },
        },
      },
      {
        id: "tab-open-1",
        parentID: "a7617eca-f8d0-4f8d-be33-f16df014aeb5",
        childrenIds: [],
        title: null,
        createdAt: 1,
        data: {
          tab: {
            savedURL: "https://example.com/open",
            savedTitle: "Open Tab",
          },
        },
      },
    ],
  },
};

describe("transformArcToSharedFolder", () => {
  it("maps space shares to pinned folders and open tabs", () => {
    const { shared, shareUrl } = transformArcToSharedFolder(spaceShareFixture);

    expect(shared.shareType).toBe("space");
    expect(shared.title).toBe("ETH - Research");
    expect(shared.emoji).toBe("🔬");
    expect(shareUrl).toBe(
      "https://arc.net/space/DB12BF26-A70F-4DD0-83D3-F02E68A9E9AE",
    );
    expect(shared.folders.map((item) => item.name)).toEqual([
      "Pinned Tab",
      "Research",
    ]);
    expect(shared.openTabs?.map((item) => item.name)).toEqual(["Open Tab"]);
  });

  it("does not surface sharedObject items as top-level folders", () => {
    const { shared } = transformArcToSharedFolder(spaceShareFixture);

    expect(shared.folders.some((item) => item.name === "EA Global")).toBe(
      false,
    );
  });

  it("parses and maps folder shares containing Arc Notes", () => {
    const parsed = ArcFolderSchema.parse({
      shareID: "08a839fa-e651-4791-805c-ad322bf330b3",
      author: "Baran",
      data: {
        root: "f6d353e5-440d-42a9-b1e6-376fbf9f77e4",
        items: [
          {
            id: "f6d353e5-440d-42a9-b1e6-376fbf9f77e4",
            parentID: null,
            childrenIds: ["f4953328-76d9-4841-9e02-9f39c186acea"],
            title: "Project",
            createdAt: 1,
            data: { list: {} },
            isUnread: false,
            originatingDevice: "9570db3d-d047-4b00-87f0-8b9efd4ac38c",
          },
          {
            id: "f4953328-76d9-4841-9e02-9f39c186acea",
            parentID: "f6d353e5-440d-42a9-b1e6-376fbf9f77e4",
            childrenIds: [],
            title: "Meeting Notes",
            createdAt: 2,
            data: {
              arcDocument: {
                arcDocumentID: "34db1a4d-c884-47e1-84ab-45d758bb05ba",
                isEditable: true,
                timeLastActiveAt: 3,
              },
            },
            isUnread: false,
            originatingDevice: "9570db3d-d047-4b00-87f0-8b9efd4ac38c",
          },
        ],
      },
    });

    const { shared } = transformArcToSharedFolder(parsed);

    expect(shared.folders).toEqual([
      {
        id: "f4953328-76d9-4841-9e02-9f39c186acea",
        name: "Meeting Notes",
        type: "tab",
        url: null,
      },
    ]);
  });

  it("parses and maps folder shares containing Easels and untitled tabs", () => {
    const parsed = ArcFolderSchema.parse({
      shareID: "60fab514-6945-475d-afb0-c1383e2abfde",
      author: "Baran",
      data: {
        root: "ae79b984-69ed-4447-8497-ff6f5ef8ddd2",
        items: [
          {
            id: "ae79b984-69ed-4447-8497-ff6f5ef8ddd2",
            parentID: null,
            childrenIds: [
              "b63a310d-fd11-435d-bfb5-68f5c7626f2d",
              "0eb02abd-45cc-4a5b-aab3-bd39ef0a89d9",
            ],
            title: "Course",
            createdAt: 1,
            data: { list: {} },
            isUnread: false,
            originatingDevice: "9570db3d-d047-4b00-87f0-8b9efd4ac38c",
          },
          {
            id: "b63a310d-fd11-435d-bfb5-68f5c7626f2d",
            parentID: "ae79b984-69ed-4447-8497-ff6f5ef8ddd2",
            childrenIds: [],
            title: null,
            createdAt: 2,
            data: {
              easel: {
                title: "Planning Board",
                easelID: "dc4a6172-c86d-423c-9b33-dabf312114b9",
                timeLastActiveAt: 3,
                shareStatus: "creatorOnly",
              },
            },
            isUnread: false,
            originatingDevice: "9570db3d-d047-4b00-87f0-8b9efd4ac38c",
          },
          {
            id: "0eb02abd-45cc-4a5b-aab3-bd39ef0a89d9",
            parentID: "ae79b984-69ed-4447-8497-ff6f5ef8ddd2",
            childrenIds: [],
            title: null,
            createdAt: 4,
            data: {
              tab: { savedURL: "https://example.com/slides" },
            },
            isUnread: false,
            originatingDevice: "9570db3d-d047-4b00-87f0-8b9efd4ac38c",
          },
        ],
      },
    });

    const { shared } = transformArcToSharedFolder(parsed);

    expect(shared.folders).toEqual([
      {
        id: "b63a310d-fd11-435d-bfb5-68f5c7626f2d",
        name: "Planning Board",
        type: "tab",
        url: null,
      },
      {
        id: "0eb02abd-45cc-4a5b-aab3-bd39ef0a89d9",
        name: "https://example.com/slides",
        type: "tab",
        url: "https://example.com/slides",
      },
    ]);
  });
});
