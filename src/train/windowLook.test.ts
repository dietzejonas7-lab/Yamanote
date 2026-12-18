import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import { describe, expect, it } from 'vitest';
import { setWindowLook } from './windowLook.ts';

function car() {
  const glass = new MeshStandardMaterial({ name: 'window', color: 0x1d2a2e, roughness: 0.05, transparent: true, opacity: 0.4, depthWrite: false });
  const root = new Group();
  const window = new Mesh(new BoxGeometry(), glass);
  const seat = new Mesh(new BoxGeometry(), new MeshStandardMaterial({ name: 'cushion' }));
  seat.userData.interior = true;
  const body = new Mesh(new BoxGeometry(), new MeshStandardMaterial({ name: 'stainless' }));
  root.add(window, seat, body);
  return { root, glass, seat, body };
}

describe('train window look', () => {
  it('closes the glass and hides the rooms', () => {
    const { root, glass, seat, body } = car();
    setWindowLook(root, false);
    expect(glass.transparent).toBe(false);
    expect(glass.opacity).toBe(1);
    expect(glass.depthWrite).toBe(true);
    expect(glass.color.getHex()).toBe(0x222c34);
    expect(seat.visible).toBe(false);
    expect(body.visible).toBe(true);
  });

  it('brings back the clear glass of the model and the rooms', () => {
    const { root, glass, seat } = car();
    setWindowLook(root, false);
    setWindowLook(root, true);
    expect(glass.transparent).toBe(true);
    expect(glass.opacity).toBe(0.4);
    expect(glass.depthWrite).toBe(false);
    expect(glass.roughness).toBe(0.05);
    expect(glass.color.getHex()).toBe(0x1d2a2e);
    expect(seat.visible).toBe(true);
  });
});
