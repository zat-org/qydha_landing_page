import dagre from "@dagrejs/dagre";
import { Position } from "@vue-flow/core";
import type { Node, Edge } from "@vue-flow/core";
import type { Match } from "~/features/tournament/models/group";

export type GraphDirection = "LR" | "LRC";

export function resolveBracketDirection(
  groupType: string,
  gamesCount: number,
  loserMatchesCount: number,
): GraphDirection {
  return (groupType.toLowerCase() == "final" && gamesCount > 32) || loserMatchesCount > 0
    ? "LRC"
    : "LR";
}
interface GraphData {
  nodes: Node<any, any, string>[];
  edges: Edge<any, any, string>[];
}

function resolveQualifyChild(
  match: Match,
  side: "us" | "them",
  byId: Map<string, Match>,
): Match | undefined {
  const id =
    side === "us" ? match.matchQualifyUsTeamId : match.matchQualifyThemTeamId;
  if (!id) return undefined;
  return byId.get(String(id)) ?? undefined;
}

export function useLayout() {
  const CreateDagreGraph = (direction: GraphDirection, obsMode = false) => {
    const dagreGraph = new dagre.graphlib.Graph();
    dagreGraph.setDefaultEdgeLabel(() => ({}));
    dagreGraph.setGraph({
      rankdir: direction,
      nodesep: obsMode ? 35 : 10,
    });
    return dagreGraph;
  };

  function layoutFromMatchesTree(
    matchesHeads: Match[],
    loserMatches: Match[],
    direction: GraphDirection,
    obsMode = false,
    allMatches: Match[] = [],
  ) {
    const nodeWidth = obsMode ? 800 : 460;
    const nodeHeight = obsMode ? 120 : 100;
    let graphData: GraphData = { nodes: [], edges: [] };
    let dagreGraph = CreateDagreGraph("LR", obsMode);

    // Prefer the flat list (API payload). Fall back to heads/losers so
    // nested object links are not required for the bracket to expand.
    const catalog =
      allMatches.length > 0
        ? allMatches
        : [...matchesHeads, ...loserMatches];
    const byId = new Map(catalog.map((m) => [String(m.id), m]));

    const createMatchEdge = (
      sourceId: string | number,
      targetId: string | number,
    ): Edge<any, any, string> => {
      let edge = {
        id: `${sourceId.toString()} => ${targetId.toString()}`,
        source: sourceId.toString(),
        target: targetId.toString(),
      };
      graphData.edges.push(edge);
      dagreGraph.setEdge(edge.source, edge.target);
      return edge;
    };

    const createMatchNode = (
      match: Match,
      isInUsTree: boolean = false,
    ): Node<any, any, string> => {
      let node = {
        id: match.id.toString(),
        data: {
          match,
          directions: {
            source: Position.Right,
            target: Position.Left,
            isInUsTree,
          },
        },
        type: "match",
        draggable: false,
        position: { x: 0, y: 0 },
      };
      graphData.nodes.push(node);
      dagreGraph.setNode(node.id.toString(), {
        width: nodeWidth,
        height: nodeHeight,
      });
      return node;
    };

    const hasNode = (id: string | number) =>
      graphData.nodes.some((n) => n.id === String(id));

    if (direction === "LR")
      matchesHeads.forEach((head) => {
        let matches: Match[] = [head];
        const seen = new Set<string>();
        while (matches.length > 0) {
          let match = matches.pop();
          if (!match) break;
          const matchId = String(match.id);
          if (seen.has(matchId)) continue;
          seen.add(matchId);
          createMatchNode(match);

          const themChild =
            resolveQualifyChild(match, "them", byId) ??
            match.matchQualifyThemTeam;
          const usChild =
            resolveQualifyChild(match, "us", byId) ?? match.matchQualifyUsTeam;

          if (themChild) {
            matches.push(themChild);
            createMatchEdge(themChild.id, match.id);
          }
          if (usChild) {
            matches.push(usChild);
            createMatchEdge(usChild.id, match.id);
          }
        }
      });
    else if (direction === "LRC") {
      matchesHeads.forEach((head) => {
        createMatchNode(head);

        let matches: Match[] = [];
        const themChild =
          resolveQualifyChild(head, "them", byId) ?? head.matchQualifyThemTeam;
        if (themChild) {
          createMatchEdge(themChild.id, head.id);
          if (!hasNode(themChild.id)) {
            matches.push(themChild);
            const seen = new Set<string>();
            while (matches.length > 0) {
              let match = matches.pop();
              if (!match) break;
              const matchId = String(match.id);
              if (seen.has(matchId)) continue;
              seen.add(matchId);
              createMatchNode(match);

              const nextThem =
                resolveQualifyChild(match, "them", byId) ??
                match.matchQualifyThemTeam;
              const nextUs =
                resolveQualifyChild(match, "us", byId) ??
                match.matchQualifyUsTeam;

              if (nextThem) {
                matches.push(nextThem);
                createMatchEdge(nextThem.id, match.id);
              }
              if (nextUs) {
                matches.push(nextUs);
                createMatchEdge(nextUs.id, match.id);
              }
            }
          }
        }

        matches = [];
        const usChild =
          resolveQualifyChild(head, "us", byId) ?? head.matchQualifyUsTeam;
        if (usChild) {
          createMatchEdge(head.id, usChild.id);
          if (!hasNode(usChild.id)) {
            matches.push(usChild);
            const seen = new Set<string>();
            while (matches.length > 0) {
              let match = matches.pop();
              if (!match) break;
              const matchId = String(match.id);
              if (seen.has(matchId)) continue;
              seen.add(matchId);
              createMatchNode(match, true);

              const nextThem =
                resolveQualifyChild(match, "them", byId) ??
                match.matchQualifyThemTeam;
              const nextUs =
                resolveQualifyChild(match, "us", byId) ??
                match.matchQualifyUsTeam;

              if (nextThem) {
                matches.push(nextThem);
                createMatchEdge(match.id, nextThem.id);
              }
              if (nextUs) {
                matches.push(nextUs);
                createMatchEdge(match.id, nextUs.id);
              }
            }
          }
        }
      });
      loserMatches.forEach((m) => {
        createMatchNode(m);
        createMatchEdge(m.matchQualifyThemTeamId!, m.id);
        createMatchEdge(m.id, m.matchQualifyUsTeamId!);
      });
    }
    dagre.layout(dagreGraph);
    return {
      nodes: graphData.nodes.map((node) => {
        const nodeWithPosition = dagreGraph.node(node.id);
        return {
          ...node,
          position: {
            x: nodeWithPosition?.x ?? 0,
            y: nodeWithPosition?.y ?? 0,
          },
        };
      }),
      edges: graphData.edges,
    };
  }

  return { layoutFromMatchesTree };
}
