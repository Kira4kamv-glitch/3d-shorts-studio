import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { VendingShort, VENDING_FRAMES } from "./videos/vending/Vending";
import { Vending3DShort, VENDING3D_FRAMES } from "./videos/vending3d/Vending3D";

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
      <Composition
        id="Vending3DShort"
        component={Vending3DShort}
        durationInFrames={VENDING3D_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
