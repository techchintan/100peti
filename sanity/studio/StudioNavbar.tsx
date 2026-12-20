"use client";

import {Box, Button, Flex, useMediaIndex} from "@sanity/ui";
import type {NavbarProps} from "sanity";

import {StudioIcons} from "./icons";

export function StudioNavbar(props: NavbarProps) {
  const isPhone = useMediaIndex() < 2;
  return (
    <Flex align="center">
      <Box flex={1}>{props.renderDefault(props)}</Box>
      <Box paddingRight={2}>
        <Button
          as="a"
          aria-label="Open website"
          href="/"
          icon={StudioIcons.openDashboard}
          mode="bleed"
          target="_blank"
          rel="noopener noreferrer"
          text={isPhone ? undefined : "Open website"}
        />
      </Box>
    </Flex>
  );
}
