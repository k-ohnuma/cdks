import { getCurrentEpochSec } from "../../shared/datetime/clock";
import { ProblemDifficulty } from "../usecase/models/virtual-contest";
import { RunVirtualContestInput } from "../usecase/run-virtual-contest";
import { get21JstEpoch } from "../usecase/virtual-contest-rules";

type VirtualContestRuntimeConfig = {
  targetContestNames: string[];
  searchMinute: number;
  createContestTitle: string;
  createContestPublic: boolean;
  createContestDuration: number;
  problemDifficulties: ProblemDifficulty[];
};

export const createRunVirtualContestInput = (
  config: VirtualContestRuntimeConfig,
  nowEpochSecond: number = getCurrentEpochSec("sec"),
): RunVirtualContestInput => ({
  targetContestNames: config.targetContestNames,
  searchMinute: config.searchMinute,
  createContestTitle: config.createContestTitle,
  createContestPublic: config.createContestPublic,
  createContestDuration: config.createContestDuration,
  problemDifficulties: config.problemDifficulties,
  startEpochSecond: get21JstEpoch(nowEpochSecond),
});
