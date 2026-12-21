import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { VendingShort, VENDING_FRAMES } from "./videos/vending/Vending";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="BridgeShort"
        component={BridgeShort}
        durationInFrames={BRIDGE_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="VendingShort"
        component={VendingShort}
        durationInFrames={VENDING_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
