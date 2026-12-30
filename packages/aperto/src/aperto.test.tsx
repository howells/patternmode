// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { Aperto } from "./index";
import type { ApertoMediaItem } from "./index";

describe(Aperto, () => {
  afterEach(() => {
    cleanup();
  });

  it("opens a single media item from the default thumbnail", async () => {
    const user = userEvent.setup();

    const media: ApertoMediaItem = {
      alt: "A mountain at sunrise",
      description: "A warm sunrise over a quiet mountain ridge.",
      src: "/large.jpg",
      thumbnailSrc: "/thumb.jpg",
      title: "Morning ridge",
      type: "image",
    };

    render(<Aperto media={media} />);

    await user.click(screen.getByRole("button", { name: "Open Morning ridge" }));

    expect(screen.getByRole("dialog", { name: "Morning ridge" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: media.alt })).toHaveAttribute("src", media.src);
    expect(screen.getByText("A warm sunrise over a quiet mountain ridge.")).toBeInTheDocument();
  });

  it("renders primitive content through the portal when defaultOpen is set", () => {
    render(
      <Aperto.Primitive.Root defaultOpen>
        <Aperto.Primitive.Portal>
          <Aperto.Primitive.Content aria-describedby={undefined}>
            <Aperto.Primitive.Title>Opened by default</Aperto.Primitive.Title>
          </Aperto.Primitive.Content>
        </Aperto.Primitive.Portal>
      </Aperto.Primitive.Root>,
    );

    expect(screen.getByRole("dialog", { name: "Opened by default" })).toBeInTheDocument();
  });

  it("passes a consumer ref on primitive content through to the dialog element", () => {
    const ref = createRef<HTMLDivElement>();

    render(
      <Aperto.Primitive.Root defaultOpen>
        <Aperto.Primitive.Portal>
          <Aperto.Primitive.Content aria-describedby={undefined} ref={ref}>
            <Aperto.Primitive.Title>With a ref</Aperto.Primitive.Title>
          </Aperto.Primitive.Content>
        </Aperto.Primitive.Portal>
      </Aperto.Primitive.Root>,
    );

    expect(ref.current).toBe(screen.getByRole("dialog", { name: "With a ref" }));
  });

  it("keeps primitive portal content closed until opened when defaultOpen is not set", () => {
    render(
      <Aperto.Primitive.Root>
        <Aperto.Primitive.Portal>
          <Aperto.Primitive.Content aria-describedby={undefined}>
            <Aperto.Primitive.Title>Closed by default</Aperto.Primitive.Title>
          </Aperto.Primitive.Content>
        </Aperto.Primitive.Portal>
      </Aperto.Primitive.Root>,
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens the represented media item from a thumbnail inside a group", async () => {
    const user = userEvent.setup();

    const media: ApertoMediaItem[] = [
      {
        alt: "Ceramic vessels on linen",
        src: "/first-large.jpg",
        thumbnailSrc: "/first-thumb.jpg",
        title: "Studio table",
        type: "image",
      },
      {
        alt: "A quiet reading nook",
        src: "/second-large.jpg",
        thumbnailSrc: "/second-thumb.jpg",
        title: "Soft afternoon",
        type: "image",
      },
    ];

    render(
      <Aperto.Group media={media}>
        <Aperto.Thumbnail index={0} />
        <Aperto.Thumbnail index={1} />
      </Aperto.Group>,
    );

    await user.click(screen.getByRole("button", { name: "Open Soft afternoon" }));

    expect(screen.getByRole("dialog", { name: "Soft afternoon" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "A quiet reading nook" })).toHaveAttribute(
      "src",
      "/second-large.jpg",
    );
  });

  it("navigates between media items in an open group", async () => {
    const user = userEvent.setup();

    const media: ApertoMediaItem[] = [
      {
        alt: "Ceramic vessels on linen",
        src: "/first-large.jpg",
        title: "Studio table",
        type: "image",
      },
      {
        alt: "A quiet reading nook",
        src: "/second-large.jpg",
        title: "Soft afternoon",
        type: "image",
      },
    ];

    render(
      <Aperto.Group media={media}>
        <Aperto.Thumbnail index={0} />
        <Aperto.Thumbnail index={1} />
      </Aperto.Group>,
    );

    await user.click(screen.getByRole("button", { name: "Open Studio table" }));
    await user.click(screen.getByRole("button", { name: "Next media" }));

    expect(screen.getByRole("dialog", { name: "Soft afternoon" })).toBeInTheDocument();
    expect(screen.getByText("2 / 2")).toBeInTheDocument();
  });

  it("renders centered svg icons for group controls", async () => {
    const user = userEvent.setup();

    const media: ApertoMediaItem[] = [
      {
        alt: "Ceramic vessels on linen",
        src: "/first-large.jpg",
        title: "Studio table",
        type: "image",
      },
      {
        alt: "A quiet reading nook",
        src: "/second-large.jpg",
        title: "Soft afternoon",
        type: "image",
      },
    ];

    render(
      <Aperto.Group media={media}>
        <Aperto.Thumbnail index={0} />
        <Aperto.Thumbnail index={1} />
      </Aperto.Group>,
    );

    await user.click(screen.getByRole("button", { name: "Open Studio table" }));

    expect(
      screen.getByRole("button", { name: "Previous media" }).querySelector("svg"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Next media" }).querySelector("svg"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close" }).querySelector("svg")).toBeInTheDocument();
  });

  it("tracks navigation direction on the expanded media stage", async () => {
    const user = userEvent.setup();

    const media: ApertoMediaItem[] = [
      {
        alt: "Ceramic vessels on linen",
        src: "/first-large.jpg",
        title: "Studio table",
        type: "image",
      },
      {
        alt: "A quiet reading nook",
        src: "/second-large.jpg",
        title: "Soft afternoon",
        type: "image",
      },
    ];

    render(
      <Aperto.Group media={media}>
        <Aperto.Thumbnail index={0} />
        <Aperto.Thumbnail index={1} />
      </Aperto.Group>,
    );

    await user.click(screen.getByRole("button", { name: "Open Studio table" }));

    expect(
      screen
        .getByRole("img", { name: "Ceramic vessels on linen" })
        .closest('[data-slot="aperto-media-stage"]'),
    ).toHaveAttribute("data-navigation-direction", "0");

    await user.click(screen.getByRole("button", { name: "Next media" }));

    expect(
      screen
        .getByRole("img", { name: "A quiet reading nook" })
        .closest('[data-slot="aperto-media-stage"]'),
    ).toHaveAttribute("data-navigation-direction", "1");

    await user.click(screen.getByRole("button", { name: "Previous media" }));

    expect(
      screen
        .getByRole("img", { name: "Ceramic vessels on linen" })
        .closest('[data-slot="aperto-media-stage"]'),
    ).toHaveAttribute("data-navigation-direction", "-1");
  });

  it("applies the selected expanded navigation motion preset", async () => {
    const user = userEvent.setup();

    const media: ApertoMediaItem[] = [
      {
        alt: "Ceramic vessels on linen",
        src: "/first-large.jpg",
        title: "Studio table",
        type: "image",
      },
      {
        alt: "A quiet reading nook",
        src: "/second-large.jpg",
        title: "Soft afternoon",
        type: "image",
      },
    ];

    render(
      <Aperto.Group media={media} navigationMotion="snap">
        <Aperto.Thumbnail index={0} />
        <Aperto.Thumbnail index={1} />
      </Aperto.Group>,
    );

    await user.click(screen.getByRole("button", { name: "Open Studio table" }));
    await user.click(screen.getByRole("button", { name: "Next media" }));

    expect(
      screen
        .getByRole("img", { name: "A quiet reading nook" })
        .closest('[data-slot="aperto-media-stage"]'),
    ).toHaveAttribute("data-navigation-motion", "snap");
  });

  it("navigates between media items with left and right arrow keys", async () => {
    const user = userEvent.setup();

    const media: ApertoMediaItem[] = [
      {
        alt: "Ceramic vessels on linen",
        src: "/first-large.jpg",
        title: "Studio table",
        type: "image",
      },
      {
        alt: "A quiet reading nook",
        src: "/second-large.jpg",
        title: "Soft afternoon",
        type: "image",
      },
    ];

    render(
      <Aperto.Group media={media}>
        <Aperto.Thumbnail index={0} />
        <Aperto.Thumbnail index={1} />
      </Aperto.Group>,
    );

    await user.click(screen.getByRole("button", { name: "Open Studio table" }));
    screen.getByRole("button", { name: "Close" }).focus();

    await user.keyboard("{ArrowRight}");

    expect(screen.getByRole("dialog", { name: "Soft afternoon" })).toBeInTheDocument();
    expect(screen.getByText("2 / 2")).toBeInTheDocument();

    await user.keyboard("{ArrowLeft}");

    expect(screen.getByRole("dialog", { name: "Studio table" })).toBeInTheDocument();
    expect(screen.getByText("1 / 2")).toBeInTheDocument();
  });

  it("opens a group on its close control, traps Tab and returns focus on Escape", async () => {
    const user = userEvent.setup();

    const media: ApertoMediaItem[] = [
      {
        alt: "Ceramic vessels on linen",
        src: "/first-large.jpg",
        title: "Studio table",
        type: "image",
      },
      {
        alt: "A quiet reading nook",
        src: "/second-large.jpg",
        title: "Soft afternoon",
        type: "image",
      },
    ];

    render(
      <Aperto.Group media={media}>
        <Aperto.Thumbnail index={0} />
        <Aperto.Thumbnail index={1} />
      </Aperto.Group>,
    );

    const thumbnail = screen.getByRole("button", { name: "Open Studio table" });
    thumbnail.focus();
    await user.keyboard("{Enter}");

    const close = screen.getByRole("button", { name: "Close" });
    await waitFor(() => {
      expect(close).toHaveFocus();
    });

    // Close is the last control, so Tab wraps to the first and Shift+Tab back.
    await user.tab();
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Previous media" })).toHaveFocus();
    });
    await user.tab({ shift: true });
    await waitFor(() => {
      expect(close).toHaveFocus();
    });

    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(thumbnail).toHaveFocus();
    });
  });

  it("opens a single item on its close control", async () => {
    const user = userEvent.setup();

    const media: ApertoMediaItem = {
      alt: "A mountain at sunrise",
      src: "/large.jpg",
      title: "Morning ridge",
      type: "image",
    };

    render(<Aperto media={media} />);

    screen.getByRole("button", { name: "Open Morning ridge" }).focus();
    await user.keyboard("{Enter}");

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
    });
  });

  it("keeps group content mounted while switching media", async () => {
    const user = userEvent.setup();

    const media: ApertoMediaItem[] = [
      {
        alt: "Ceramic vessels on linen",
        src: "/first-large.jpg",
        title: "Studio table",
        type: "image",
      },
      {
        alt: "A quiet reading nook",
        src: "/second-large.jpg",
        title: "Soft afternoon",
        type: "image",
      },
    ];

    render(
      <Aperto.Group media={media}>
        <Aperto.Thumbnail index={0} />
        <Aperto.Thumbnail index={1} />
      </Aperto.Group>,
    );

    await user.click(screen.getByRole("button", { name: "Open Studio table" }));

    const openedContent = document.querySelector('[data-slot="aperto-content"]');

    await user.click(screen.getByRole("button", { name: "Next media" }));

    expect(document.querySelector('[data-slot="aperto-content"]')).toBe(openedContent);
    expect(screen.getByRole("dialog", { name: "Soft afternoon" })).toBeInTheDocument();
  });

  it("uses the custom image renderer for thumbnails and expanded media", async () => {
    const user = userEvent.setup();

    const media: ApertoMediaItem = {
      alt: "Minimal kitchen shelf",
      src: "/large.jpg",
      thumbnailSrc: "/thumb.jpg",
      title: "Oak and stone",
      type: "image",
    };

    const { container } = render(
      <Aperto
        media={media}
        renderImage={({ item: _item, variant, ...props }) => (
          <svg
            aria-label={props.alt ?? ""}
            data-rendered-by="custom-image"
            data-src={String(props.src)}
            data-variant={variant}
          />
        )}
      />,
    );

    expect(screen.getByRole("button", { name: "Open Oak and stone" })).toBeInTheDocument();
    expect(container.querySelector('[data-variant="thumbnail"]')).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Open Oak and stone" }));

    expect(screen.getByLabelText("Minimal kitchen shelf")).toHaveAttribute(
      "data-rendered-by",
      "custom-image",
    );
    expect(screen.getByLabelText("Minimal kitchen shelf")).toHaveAttribute(
      "data-variant",
      "expanded",
    );
  });

  it("renders video media with a thumbnail and expanded controls", async () => {
    const user = userEvent.setup();

    const media: ApertoMediaItem = {
      alt: "A slow interior pan",
      poster: "/film-poster.jpg",
      src: "/film.mp4",
      thumbnailSrc: "/film-thumb.jpg",
      title: "Quiet room study",
      type: "video",
    };

    render(<Aperto media={media} />);

    await user.click(screen.getByRole("button", { name: "Open Quiet room study" }));

    expect(screen.getByLabelText("A slow interior pan")).toHaveAttribute("src", "/film.mp4");
    expect(screen.getByLabelText("A slow interior pan")).toHaveAttribute(
      "poster",
      "/film-poster.jpg",
    );
  });

  it("supports a controlled active media item", async () => {
    const user = userEvent.setup();

    const media: ApertoMediaItem[] = [
      {
        alt: "Ceramic vessels on linen",
        src: "/first-large.jpg",
        title: "Studio table",
        type: "image",
      },
      {
        alt: "A quiet reading nook",
        src: "/second-large.jpg",
        title: "Soft afternoon",
        type: "image",
      },
    ];

    const changes: number[] = [];

    render(
      <Aperto.Group
        index={1}
        media={media}
        onIndexChange={(nextIndex) => {
          changes.push(nextIndex);
        }}
      >
        <Aperto.Thumbnail index={0} />
        <Aperto.Thumbnail index={1} />
      </Aperto.Group>,
    );

    await user.click(screen.getByRole("button", { name: "Open Studio table" }));

    expect(changes).toStrictEqual([0]);
    expect(screen.getByRole("dialog", { name: "Soft afternoon" })).toBeInTheDocument();
  });
});
