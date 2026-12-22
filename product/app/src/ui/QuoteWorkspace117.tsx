import { Text, View, type ImageSourcePropType } from 'react-native';
import { WorkshopFrame117 } from './WorkshopFrame117';
import { QuoteHome117 } from './QuoteHomeScreen117';
import { CatalogScreen117 } from './CatalogScreen117';
import { BudgetScreen117 } from './BudgetScreen117';
import { EditorScreen117 } from './EditorScreen117';
import { SupplyPicker117, SecondPicker117 } from './SupplyPicker117';
import { EditorUndo117 } from './EditorUndo117';
import { Clients117 } from './Clients117';
import { DiscountSheet117 } from './DiscountSheet117';
import { useQuoteWorkspaceController117, type QuoteWorkspace117Props } from './useQuoteWorkspaceController117';
import type { Handoff117 } from '../quote/workspace117';

export function QuoteWorkspace117(props: QuoteWorkspace117Props) {
  const {
    ctx, night, textScale, accountName, alerts, late, reducedMotion, locked,
    flower, seasonLabel, people, canBook117, photos, onDesk, homeGestos, homeOrdersToday,
    homePhotos, drafts,
  } = props;
  const {
    state, draft, editorDraft, activeOption, activeIndex, dialog, scale,
    undoVisible, undoLabel, undoKeyRef, photoMessage, clientPick, setClientPick,
    pickClient, run, close, renderKey, ctxEpochRef, sessionRef, token, mountedRef,
    lockedRef, currentRef, handlePhoto, onHandoffRef,
  } = useQuoteWorkspaceController117(props);

  return (
    <View
      style={{ flex: 1, minHeight: 0, display: locked ? 'none' : 'flex' }}
      accessibilityElementsHidden={locked}
      importantForAccessibility={locked ? 'no-hide-descendants' : 'auto'}
      pointerEvents={locked ? 'none' : 'auto'}
    >
    <WorkshopFrame117
      key={`${renderKey}:${ctxEpochRef.current}`}
      current="home"
      onOpen={(target) => {
        run({ kind: 'navigation', target });
      }}
      night={night}
      reducedMotion={reducedMotion}
      textScale={scale}
      accountName={accountName}
      alerts={alerts}
      late={late}
    >
      {state.page === 'home' ? (
        <QuoteHome117
          data={{
            ...ctx.data,
            photos: homePhotos ?? ctx.data.photos,
            feed: {
              ...ctx.data.feed,
              ...(homeOrdersToday !== undefined ? { today: homeOrdersToday } : {}),
              ...(drafts !== undefined ? {
                drafts: drafts.filter((row) => row.sent !== true),
                waiting: drafts.filter((row) => row.sent === true && row.answer === undefined),
              } : {}),
            },
          }}
          night={night}
          textScale={scale}
          onOpen={(action) => {
            run({ kind: 'home', action });
          }}
          flower={flower}
          {...(homeGestos !== undefined ? { gestos: homeGestos } : {})}
        />
      ) : state.page === 'catalog' ? (
        <CatalogScreen117
          data={{ ...ctx.data, photos: homePhotos ?? ctx.data.photos }}
          night={night}
          textScale={scale}
          onOpen={(action) => {
            run({ kind: 'home', action });
          }}
        />
      ) : state.page === 'budget' ? (
        <BudgetScreen117
          data={ctx.data}
          night={night}
          textScale={scale}
          onOpen={(action) => {
            run({ kind: 'budget', action });
          }}
        />
      ) : draft !== null ? (
        <EditorScreen117
          draft={editorDraft ?? draft}
          night={night}
          textScale={scale}
          canBook={canBook117}
          onEvent={(event) => {
            if (event.kind === 'menu') {
              if (!mountedRef.current || lockedRef.current || token !== sessionRef.current) return;
              const menuState = currentRef.current;
              if (menuState.page !== 'editor' || menuState.binding === null) return;
              const handoff: Handoff117 = { input: { kind: 'editor', event }, state: menuState };
              if (onDesk !== undefined) {
                onDesk(handoff, () => (
                  mountedRef.current && !lockedRef.current && token === sessionRef.current
                    ? currentRef.current
                    : null
                ));
              } else {
                onHandoffRef.current(handoff);
              }
              return;
            }
            if (
              photos !== undefined &&
              (event.kind === 'photo' || event.kind === 'noPhoto')
            ) {
              handlePhoto(event.kind);
              return;
            }
            run({ kind: 'editor', event });
          }}
        />
      ) : null}

      {dialog !== null && draft !== null && activeOption !== undefined ? (
        <DiscountSheet117
          locked={locked}
          night={night}
          textScale={scale}
          price={activeOption.final}
          reason={activeOption.reason}
          onClose={() => {
            close(dialog);
          }}
          onApply={(amount, reason) => {
            return run({ kind: 'applyDiscount', amount, reason }) as boolean;
          }}
          {...(dialog === 'missing' ? { missing: activeIndex + 1 } : {})}
        />
      ) : null}

      {state.page === 'editor' && state.binding !== null && state.dialog === 'supply' ? (
        <SupplyPicker117
          state={state.binding}
          ctx={ctx}
          night={night}
          textScale={scale}
          onClose={() => close('supply')}
          onPick={(choice) => run({ kind: 'pick', choice })}
          onCreate={() => {
            run({ kind: 'create' });
          }}
          seasonLabel={seasonLabel}
        />
      ) : null}

      {state.page === 'editor' && state.binding !== null && state.dialog === 'second' ? (
        <SecondPicker117
          state={state.binding}
          ctx={ctx}
          night={night}
          textScale={scale}
          onClose={() => close('second')}
          onPick={(choice) => run({ kind: 'second', choice })}
        />
      ) : null}

      {photoMessage !== null && !locked ? (
        <View
          accessible
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={{
            backgroundColor: '#153253',
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 8,
            marginHorizontal: 16,
            marginBottom: 8,
          }}
        >
          <Text style={{ color: '#ffffff' }}>{photoMessage}</Text>
        </View>
      ) : null}

      {state.page === 'editor' && undoVisible && state.undo !== null ? (
        <EditorUndo117
          key={`${state.undo}:${undoKeyRef.current}`}
          label={undoLabel}
          onUndo={() => {
            run({ kind: 'undo' });
          }}
          onExpire={() => {
            run({ kind: 'expire' });
          }}
          night={night}
          textScale={scale}
        />
      ) : null}

    </WorkshopFrame117>
    {people !== undefined &&
    clientPick !== null &&
    !locked &&
    clientPick.ctx === ctx &&
    clientPick.token === token &&
    clientPick.token === sessionRef.current &&
    state.ctx === ctx &&
    state.page === 'editor' &&
    state.binding !== null &&
    state.dialog === null &&
    state.binding.pair.scope.proposal === clientPick.proposal ? (
      <Clients117
        people={people}
        {...(!clientPick.history ? { pick: pickClient } : {})}
        selectedId={state.clientId ?? null}
        cancel={() => { setClientPick(null); }}
      />
    ) : null}
    </View>
  );
}
